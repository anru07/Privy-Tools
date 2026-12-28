import { describe, expect, it } from "vitest";
import {
  docxBlocksToPdf,
  pdfLinesToDocx,
  rowsToPdf,
  sanitizeWinAnsi,
} from "../src/lib/officeConvert";

describe("office conversions", () => {
  it("sanitizes smart quotes, dashes, and unsupported Unicode cleanly for Helvetica", () => {
    const res = sanitizeWinAnsi("“Hello” — test… 😀");
    expect(res.text).toBe('"Hello" - test... ?');
    expect(res.replacedCount).toBe(1);
  });

  it("generates genuinely editable .docx bytes (ZIP/OOXML) with headings and bullets", async () => {
    const out = await pdfLinesToDocx(
      [
        { text: "Project Report", fontSize: 18, pageNumber: 1 },
        { text: "Body paragraph with editable text.", fontSize: 11, pageNumber: 1 },
        { text: "• First bullet item", fontSize: 11, pageNumber: 1 },
        { text: "Page two line", fontSize: 11, pageNumber: 2 },
      ],
      { title: "Report" },
    );
    expect(out.bytes[0]).toBe(0x50); // P (ZIP signature PK)
    expect(out.bytes[1]).toBe(0x4b); // K
    expect(out.headingCount).toBe(1);
    expect(out.paragraphCount).toBeGreaterThanOrEqual(4);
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
