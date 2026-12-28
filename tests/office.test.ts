import { describe, expect, it } from "vitest";
import {
  detectUnicodeScripts,
  docxBlocksToPdf,
  pdfLinesToDocx,
  rowsToPdf,
  sanitizeWinAnsi,
} from "../src/lib/officeConvert";
import { inspectZipSafety } from "../src/lib/zipGuard";

describe("office conversions", () => {
  it("sanitizes smart quotes, dashes, and unsupported Unicode cleanly for Helvetica", () => {
    const res = sanitizeWinAnsi("“Hello” — test… 😀");
    expect(res.text).toBe('"Hello" - test... ?');
    expect(res.replacedCount).toBe(1);
  });

  it("detects Malayalam, Hindi, Arabic, and Emoji scripts without silent replacement", () => {
    const ml = detectUnicodeScripts("മലയാളം കേരളം");
    expect(ml.nonWinAnsiCount).toBeGreaterThan(0);
    expect(ml.scripts).toContain("Malayalam");

    const hi = detectUnicodeScripts("हिन्दी नमस्ते");
    expect(hi.nonWinAnsiCount).toBeGreaterThan(0);
    expect(hi.scripts).toContain("Devanagari (Hindi)");

    const mixed = detectUnicodeScripts("Hello مرحبا 👍");
    expect(mixed.scripts).toContain("Arabic");
    expect(mixed.scripts).toContain("Emoji");

    const latin = detectUnicodeScripts("Clean “English” — 2026.");
    expect(latin.nonWinAnsiCount).toBe(0);
    expect(latin.scripts).toEqual([]);
  });

  it("generates genuinely editable .docx bytes (ZIP/OOXML) with headings, bullets, and numbered lists", async () => {
    const out = await pdfLinesToDocx(
      [
        { text: "Project Report", fontSize: 18, pageNumber: 1 },
        { text: "Body paragraph with", fontSize: 11, pageNumber: 1 },
        { text: "continuation text.", fontSize: 11, pageNumber: 1 },
        { text: "• First bullet item", fontSize: 11, pageNumber: 1 },
        { text: "1. First numbered item", fontSize: 11, pageNumber: 1 },
        { text: "Page two line.", fontSize: 11, pageNumber: 2 },
      ],
      { title: "Report" },
    );
    expect(out.bytes[0]).toBe(0x50); // P (ZIP signature PK)
    expect(out.bytes[1]).toBe(0x4b); // K
    expect(out.headingCount).toBe(1);
    expect(out.paragraphCount).toBeGreaterThanOrEqual(4);
    expect(inspectZipSafety(out.bytes).ok).toBe(true);

    // 2-line even-length heading + body regression check
    const twoLine = await pdfLinesToDocx([
      { text: "Heading Title", fontSize: 18, pageNumber: 1 },
      { text: "Regular body sentence.", fontSize: 11, pageNumber: 1 },
    ]);
    expect(twoLine.headingCount).toBe(1);
  });

  it("guards against invalid and oversized ZIP archives before decompression", async () => {
    expect(inspectZipSafety(new Uint8Array([1, 2, 3])).ok).toBe(false);
    expect(inspectZipSafety(new Uint8Array(64)).ok).toBe(false);
    const valid = await pdfLinesToDocx([
      { text: "Safe doc.", fontSize: 11, pageNumber: 1 },
    ]);
    expect(inspectZipSafety(valid.bytes, { maxEntries: 2 }).ok).toBe(false);
    expect(inspectZipSafety(valid.bytes, { maxUncompressedBytes: 100 }).ok).toBe(false);
  });

  it("exports spreadsheet rows and docx blocks to valid multi-page vector PDFs", async () => {
    const rows = [
      ["Name", "Role", "Score"],
      ...Array.from({ length: 60 }, (_, i) => [`User ${i + 1}`, "Engineer", String(80 + (i % 20))]),
    ];
    const sheetPdf = await rowsToPdf(rows, {
      paperSize: "a4",
      orientation: "landscape",
      title: "Results",
    });
    expect(sheetPdf.bytes[0]).toBe(0x25); // %PDF
    expect(sheetPdf.pageCount).toBeGreaterThanOrEqual(2);

    const docPdf = await docxBlocksToPdf([
      { kind: "heading", level: 1, text: "Quarterly Summary" },
      { kind: "paragraph", text: "Clean local PDF export with zero uploads." },
      { kind: "listItem", text: "Item one" },
      { kind: "table", rows: [["Metric", "Value"], ["Tools", "26"]] },
    ]);
    expect(docPdf.bytes[0]).toBe(0x25); // %PDF
    expect(docPdf.pageCount).toBe(1);
  });
});
