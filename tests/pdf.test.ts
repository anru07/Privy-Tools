import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  inspectPdf,
  isPdfHeader,
  mergePdfs,
  parsePageRanges,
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
});
