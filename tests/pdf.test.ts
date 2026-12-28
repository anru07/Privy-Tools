import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  addPdfPageNumbers,
  computeImagePdfLayout,
  computePdfCompressionStats,
  imagesToPdf,
  inspectPdf,
  isPdfHeader,
  mergePdfs,
  optimizePdfLossless,
  parsePageRanges,
  removePdfPages,
  reorderPdfPages,
  rotatePdfPages,
  splitPdf,
} from "../packages/pdf/src";

async function makeSamplePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([200 + i * 10, 300]);
  }
  return doc.save();
}

describe("@privy-tools/pdf", () => {
  it("validates PDF headers and parses page ranges accurately", () => {
    expect(isPdfHeader(new TextEncoder().encode("%PDF-1.7"))).toBe(true);
    expect(isPdfHeader(new TextEncoder().encode("NOTPDF"))).toBe(false);

    expect(parsePageRanges("1-3, 5, 2", 6)).toEqual({
      ok: true,
      indices: [0, 1, 2, 4, 1],
    });
    expect(parsePageRanges("4-2", 6).ok).toBe(false);
    expect(parsePageRanges("1-9", 6).ok).toBe(false);
    expect(parsePageRanges("abc", 6).ok).toBe(false);
    expect(parsePageRanges("", 6).ok).toBe(false);
  });

  it("inspects, merges, and splits real generated PDFs", async () => {
    const a = await makeSamplePdf(2);
    const b = await makeSamplePdf(3);

    const infoA = await inspectPdf(a, {}, "a.pdf");
    expect(infoA.ok).toBe(true);
    if (infoA.ok) expect(infoA.pageCount).toBe(2);

    const merged = await mergePdfs([
      { name: "a.pdf", bytes: a },
      { name: "b.pdf", bytes: b },
    ]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) return;
    expect(merged.pageCount).toBe(5);
    expect(merged.fileCount).toBe(2);

    const split = await splitPdf(merged.bytes, "2-4, 1");
    expect(split.ok).toBe(true);
    if (!split.ok) return;
    expect(split.pageCount).toBe(4);
    const recheck = await inspectPdf(split.bytes);
    expect(recheck.ok).toBe(true);
    if (recheck.ok) expect(recheck.pageCount).toBe(4);
  });

  it("rejects non-PDF, corrupt PDF, and page-limit violations clearly", async () => {
    const bad = await inspectPdf(new TextEncoder().encode("hello"), {}, "x.txt");
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.code).toBe("NOT_A_PDF");

    const corrupt = await inspectPdf(
      new TextEncoder().encode("%PDF-1.7\ngarbage"),
      {},
      "broken.pdf",
    );
    expect(corrupt.ok).toBe(false);
    if (!corrupt.ok) expect(corrupt.code).toBe("CORRUPT_PDF");

    const a = await makeSamplePdf(3);
    const limited = await mergePdfs(
      [
        { name: "a.pdf", bytes: a },
        { name: "b.pdf", bytes: a },
      ],
      { maxPages: 4 },
    );
    expect(limited.ok).toBe(false);
    if (!limited.ok) expect(limited.code).toBe("TOO_MANY_PAGES");
  });

  it("rejects excessive page-range expansion before allocating indices", () => {
    const huge = parsePageRanges("1-1000000", 1_000_000, 500);
    expect(huge.ok).toBe(false);
    if (!huge.ok) expect(huge.code).toBe("TOO_MANY_PAGES");

    const repeated = parsePageRanges(
      Array.from({ length: 10 }, () => "1-100").join(","),
      100,
      500,
    );
    expect(repeated.ok).toBe(false);
    if (!repeated.ok) expect(repeated.code).toBe("TOO_MANY_PAGES");

    const tooLong = parsePageRanges("1,".repeat(1200) + "1", 5, 500);
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) expect(tooLong.code).toBe("INVALID_PAGE_RANGE");
  });

  it("preserves exact page dimensions when merging and splitting", async () => {
    const a = await makeSamplePdf(2); // [200x300, 210x300]
    const b = await makeSamplePdf(1); // [200x300]
    const merged = await mergePdfs([
      { name: "a.pdf", bytes: a },
      { name: "b.pdf", bytes: b },
    ]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) return;

    const loaded = await PDFDocument.load(merged.bytes);
    expect(loaded.getPage(0).getSize()).toEqual({ width: 200, height: 300 });
    expect(loaded.getPage(1).getSize()).toEqual({ width: 210, height: 300 });
    expect(loaded.getPage(2).getSize()).toEqual({ width: 200, height: 300 });

    const split = await splitPdf(merged.bytes, "2");
    expect(split.ok).toBe(true);
    if (!split.ok) return;
    const splitDoc = await PDFDocument.load(split.bytes);
    expect(splitDoc.getPage(0).getSize()).toEqual({ width: 210, height: 300 });
  });

  it("handles empty and truncated PDF headers safely", async () => {
    expect((await inspectPdf(new Uint8Array(0))).ok).toBe(false);
    expect(
      (await splitPdf(new TextEncoder().encode("%PDF-1.7"), "1")).ok,
    ).toBe(false);
    expect((await mergePdfs([])).ok).toBe(false);
  });

  it("computes PDF image layout and converts PNG bytes into a multi-page PDF", async () => {
    const landscape = computeImagePdfLayout(1600, 900, {
      pageSize: "a4",
      orientation: "auto",
      margin: 20,
    });
    expect(landscape.pageWidth).toBeGreaterThan(landscape.pageHeight);
    expect(landscape.drawX).toBeGreaterThanOrEqual(20);
    expect(landscape.drawY).toBeGreaterThanOrEqual(20);

    const fit = computeImagePdfLayout(300, 200, { pageSize: "fit", margin: 10 });
    expect(fit.pageWidth).toBe(320);
    expect(fit.pageHeight).toBe(220);

    // Valid 1x1 transparent PNG
    const onePxPng = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      ),
    );
    const out = await imagesToPdf(
      [
        { name: "first.png", mime: "image/png", bytes: onePxPng },
        { name: "second.png", mime: "image/png", bytes: onePxPng },
      ],
      { pageSize: "letter", orientation: "portrait", margin: 24 },
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.pageCount).toBe(2);
    const check = await inspectPdf(out.bytes);
    expect(check.ok).toBe(true);
    if (check.ok) expect(check.pageCount).toBe(2);

    expect((await imagesToPdf([])).ok).toBe(false);
  });

  it("removes, rotates, and reorders PDF pages accurately", async () => {
    const sample = await makeSamplePdf(3); // widths: 200, 210, 220

    // Remove middle page
    const removed = await removePdfPages(sample, [1]);
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.pageCount).toBe(2);
    const removedDoc = await PDFDocument.load(removed.bytes);
    expect(removedDoc.getPage(0).getSize().width).toBe(200);
    expect(removedDoc.getPage(1).getSize().width).toBe(220);

    // Reject removing all pages
    expect((await removePdfPages(sample, [0, 1, 2])).ok).toBe(false);

    // Rotate page 1 by 90 deg and page 2 by 180 deg
    const rotated = await rotatePdfPages(sample, [
      { pageIndex: 0, deltaDegrees: 90 },
      { pageIndex: 1, deltaDegrees: 180 },
    ]);
    expect(rotated.ok).toBe(true);
    if (!rotated.ok) return;
    const rotatedDoc = await PDFDocument.load(rotated.bytes);
    expect(rotatedDoc.getPage(0).getRotation().angle).toBe(90);
    expect(rotatedDoc.getPage(1).getRotation().angle).toBe(180);
    expect(rotatedDoc.getPage(2).getRotation().angle).toBe(0);

    // Reject non-90 rotation
    expect(
      (await rotatePdfPages(sample, [{ pageIndex: 0, deltaDegrees: 45 }])).ok,
    ).toBe(false);

    // Reorder pages: [2, 0, 1]
    const reordered = await reorderPdfPages(sample, [2, 0, 1]);
    expect(reordered.ok).toBe(true);
    if (!reordered.ok) return;
    const reorderedDoc = await PDFDocument.load(reordered.bytes);
    expect(reorderedDoc.getPage(0).getSize().width).toBe(220);
    expect(reorderedDoc.getPage(1).getSize().width).toBe(200);
    expect(reorderedDoc.getPage(2).getSize().width).toBe(210);

    // Reject out-of-bounds reorder
    expect((await reorderPdfPages(sample, [0, 9])).ok).toBe(false);
  });

  it("stamps vector page numbers with skip-first-page option", async () => {
    const sample = await makeSamplePdf(3);
    const numbered = await addPdfPageNumbers(sample, {
      position: "bottom-center",
      format: "page-n-of-total",
      startNumber: 1,
      skipFirstPage: true,
      fontSize: 12,
      margin: 24,
    });
    expect(numbered.ok).toBe(true);
    if (!numbered.ok) return;
    expect(numbered.pageCount).toBe(3);
    expect(numbered.bytes.byteLength).toBeGreaterThan(sample.byteLength);

    expect((await addPdfPageNumbers(new Uint8Array(0))).ok).toBe(false);
  });

  it("optimizes PDF losslessly and reports honest compression statistics", async () => {
    const sample = await makeSamplePdf(4);
    const opt = await optimizePdfLossless(sample, {
      useObjectStreams: true,
      stripInfoMetadata: true,
    });
    expect(opt.ok).toBe(true);
    if (!opt.ok) return;
    expect(opt.pageCount).toBe(4);
    const check = await inspectPdf(opt.bytes);
    expect(check.ok).toBe(true);

    const smaller = computePdfCompressionStats(2000, 1200);
    expect(smaller.smaller).toBe(true);
    expect(smaller.savedPercent).toBe(40);

    const larger = computePdfCompressionStats(1000, 1300);
    expect(larger.smaller).toBe(false);
    expect(larger.savedBytes).toBe(-300);
  });
});
