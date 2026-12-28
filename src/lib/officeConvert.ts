import { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from "docx";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

export interface ExtractedDocLine {
  text: string;
  fontSize: number;
  pageNumber: number;
}

/**
 * Replaces characters outside pdf-lib StandardFonts WinAnsi encoding so PDF
 * export never crashes on curly quotes, em-dashes, bullets, or unsupported scripts.
 */
export function sanitizeWinAnsi(input: string): {
  text: string;
  replacedCount: number;
} {
  let replaced = 0;
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF\u25E6]/g, "*")
    .replace(/\u00A0/g, " ")
    .replace(/\t/g, "  ");

  let out = "";
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += ch;
    } else if (ch === "\n" || ch === "\r") {
      out += " ";
    } else {
      out += "?";
      replaced++;
    }
  }
  return { text: out, replacedCount: replaced };
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safeMax = Math.max(20, maxWidth);
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${cur} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= safeMax) {
      cur = candidate;
    } else {
      lines.push(cur);
      cur = words[i];
    }
  }
  lines.push(cur);
  // Hard-break single ultra-long tokens if they still exceed maxWidth
  const finalLines: string[] = [];
  for (const line of lines) {
    if (font.widthOfTextAtSize(line, fontSize) <= safeMax) {
      finalLines.push(line);
      continue;
    }
    let chunk = "";
    for (const ch of line) {
      if (chunk && font.widthOfTextAtSize(chunk + ch, fontSize) > safeMax) {
        finalLines.push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    if (chunk) finalLines.push(chunk);
  }
  return finalLines;
}

/**
 * Generates a genuinely editable .docx document (paragraphs, detected headings,
 * bullet lists, and page breaks) from extracted PDF text geometry.
 * NEVER embeds raster page images inside .docx.
 */
export async function pdfLinesToDocx(
  lines: ExtractedDocLine[],
  options: { title?: string } = {},
): Promise<{ bytes: Uint8Array; paragraphCount: number; headingCount: number }> {
  const sizes = lines.map((l) => l.fontSize).filter((s) => Number.isFinite(s) && s > 0).sort((a, b) => a - b);
  const medianSize = sizes.length > 0 ? sizes[Math.floor(sizes.length / 2)] : 11;

  const children: Paragraph[] = [];
  let headingCount = 0;
  let lastPage = 1;

  for (const line of lines) {
    const trimmed = line.text.trim();
    if (!trimmed) continue;
    if (line.pageNumber > lastPage) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      lastPage = line.pageNumber;
    }
    const isHeading = line.fontSize >= medianSize * 1.28 && trimmed.length <= 120;
    const isSubheading = !isHeading && line.fontSize >= medianSize * 1.12 && trimmed.length <= 120;
    const bulletMatch = trimmed.match(/^(?:[•*\-–])\s+(.+)$/);

    if (isHeading) {
      headingCount++;
      children.push(
        new Paragraph({
          text: trimmed,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 160, after: 80 },
        }),
      );
    } else if (isSubheading) {
      headingCount++;
      children.push(
        new Paragraph({
          text: trimmed,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 120, after: 60 },
        }),
      );
    } else if (bulletMatch) {
      children.push(
        new Paragraph({
          text: bulletMatch[1],
          bullet: { level: 0 },
          spacing: { after: 60 },
        }),
      );
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: trimmed })],
          spacing: { after: 100 },
        }),
      );
    }
  }

  if (children.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: "No selectable text was detected in this PDF. Scanned PDFs require OCR before editable Word conversion.",
          }),
        ],
      }),
    );
  }

  const doc = new Document({
    title: options.title,
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  const blobBytes = new Uint8Array(await blob.arrayBuffer());
  return {
    bytes: blobBytes,
    paragraphCount: children.length,
    headingCount,
  };
}

export type DocBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "listItem"; text: string }
  | { kind: "table"; rows: string[][] };

/** Safely parses Mammoth HTML output into structured blocks (zero dangerouslySetInnerHTML). */
export function parseSafeDocxBlocks(html: string): DocBlock[] {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(html, "text/html");
  const blocks: DocBlock[] = [];

  for (const el of Array.from(parsed.body.children)) {
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      const t = (el.textContent ?? "").trim();
      if (t) blocks.push({ kind: "heading", level: Number(tag[1]), text: t });
    } else if (tag === "p") {
      const t = (el.textContent ?? "").trim();
      if (t) blocks.push({ kind: "paragraph", text: t });
    } else if (tag === "ul" || tag === "ol") {
      for (const li of Array.from(el.querySelectorAll("li"))) {
        const t = (li.textContent ?? "").trim();
        if (t) blocks.push({ kind: "listItem", text: t });
      }
    } else if (tag === "table") {
      const rows: string[][] = [];
      for (const tr of Array.from(el.querySelectorAll("tr"))) {
        const cells = Array.from(tr.querySelectorAll("th,td")).map((c) =>
          (c.textContent ?? "").trim(),
        );
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ kind: "table", rows });
    } else {
      const t = (el.textContent ?? "").trim();
      if (t) blocks.push({ kind: "paragraph", text: t });
    }
  }
  return blocks;
}

export interface TablePdfOptions {
  paperSize?: "a4" | "letter";
  orientation?: "landscape" | "portrait";
  margin?: number;
  fontSize?: number;
  headerRow?: boolean;
  title?: string;
}

const PAPER_DIMS: Record<"a4" | "letter", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/** Renders spreadsheet rows into a crisp vector PDF with repeating headers. */
export async function rowsToPdf(
  rows: string[][],
  options: TablePdfOptions = {},
): Promise<{ bytes: Uint8Array; pageCount: number; replacedChars: number }> {
  const paper = options.paperSize ?? "a4";
  const orient = options.orientation ?? "landscape";
  const margin = Math.max(18, Math.min(72, options.margin ?? 28));
  const fontSize = Math.max(7, Math.min(12, options.fontSize ?? 9));
  const hasHeader = options.headerRow ?? true;

  const [baseW, baseH] = PAPER_DIMS[paper];
  const pageW = orient === "landscape" ? baseH : baseW;
  const pageH = orient === "landscape" ? baseW : baseH;
  const usableW = pageW - margin * 2;
  const lineH = fontSize * 1.35;

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const colCount = Math.max(1, ...rows.map((r) => r.length));
  const colW = usableW / colCount;
  let replacedChars = 0;

  let page = doc.addPage([pageW, pageH]);
  let y = pageH - margin;

  function drawRow(cells: string[], isHeader: boolean) {
    const f = isHeader ? bold : font;
    const wrapped = Array.from({ length: colCount }, (_, c) => {
      const san = sanitizeWinAnsi(cells[c] ?? "");
      replacedChars += san.replacedCount;
      return wrapText(san.text, f, fontSize, colW - 8);
    });
    const maxLines = Math.max(1, ...wrapped.map((w) => w.length));
    const rowH = maxLines * lineH + 6;

    if (y - rowH < margin) {
      page = doc.addPage([pageW, pageH]);
      y = pageH - margin;
      if (hasHeader && rows.length > 0 && !isHeader) {
        drawRow(rows[0], true);
      }
    }

    if (isHeader) {
      page.drawRectangle({
        x: margin,
        y: y - rowH,
        width: usableW,
        height: rowH,
        color: rgb(0.92, 0.95, 0.93),
      });
    }

    for (let c = 0; c < colCount; c++) {
      const x = margin + c * colW;
      page.drawRectangle({
        x,
        y: y - rowH,
        width: colW,
        height: rowH,
        borderColor: rgb(0.8, 0.84, 0.82),
        borderWidth: 0.5,
      });
      wrapped[c].forEach((line, li) => {
        page.drawText(line, {
          x: x + 4,
          y: y - 4 - fontSize - li * lineH,
          size: fontSize,
          font: f,
          color: rgb(0.08, 0.18, 0.15),
        });
      });
    }
    y -= rowH;
  }

  if (options.title) {
    const san = sanitizeWinAnsi(options.title);
    replacedChars += san.replacedCount;
    page.drawText(san.text, {
      x: margin,
      y: y - 14,
      size: 13,
      font: bold,
      color: rgb(0.07, 0.25, 0.2),
    });
    y -= 24;
  }

  rows.forEach((row, idx) => {
    drawRow(row, hasHeader && idx === 0);
  });

  const bytes = await doc.save();
  return { bytes, pageCount: doc.getPageCount(), replacedChars };
}

/** Renders parsed DOCX structural blocks into a crisp paginated vector PDF. */
export async function docxBlocksToPdf(
  blocks: DocBlock[],
  options: { paperSize?: "a4" | "letter"; margin?: number } = {},
): Promise<{ bytes: Uint8Array; pageCount: number; replacedChars: number }> {
  const [pageW, pageH] = PAPER_DIMS[options.paperSize ?? "a4"];
  const margin = Math.max(24, Math.min(72, options.margin ?? 44));
  const usableW = pageW - margin * 2;

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let replacedChars = 0;

  let page = doc.addPage([pageW, pageH]);
  let y = pageH - margin;

  function ensureSpace(h: number) {
    if (y - h < margin) {
      page = doc.addPage([pageW, pageH]);
      y = pageH - margin;
    }
  }

  for (const block of blocks) {
    if (block.kind === "heading") {
      const size = block.level <= 1 ? 18 : block.level === 2 ? 15 : 13;
      const lineH = size * 1.35;
      const san = sanitizeWinAnsi(block.text);
      replacedChars += san.replacedCount;
      const lines = wrapText(san.text, bold, size, usableW);
      y -= 6;
      for (const line of lines) {
        ensureSpace(lineH);
        page.drawText(line, { x: margin, y: y - size, size, font: bold, color: rgb(0.07, 0.25, 0.2) });
        y -= lineH;
      }
      y -= 4;
    } else if (block.kind === "paragraph" || block.kind === "listItem") {
      const size = 11;
      const lineH = size * 1.45;
      const prefix = block.kind === "listItem" ? "* " : "";
      const indent = block.kind === "listItem" ? 14 : 0;
      const san = sanitizeWinAnsi(prefix + block.text);
      replacedChars += san.replacedCount;
      const lines = wrapText(san.text, font, size, usableW - indent);
      for (const line of lines) {
        ensureSpace(lineH);
        page.drawText(line, { x: margin + indent, y: y - size, size, font, color: rgb(0.1, 0.14, 0.12) });
        y -= lineH;
      }
      y -= block.kind === "listItem" ? 2 : 6;
    } else if (block.kind === "table") {
      const size = 9;
      const lineH = size * 1.35;
      const cols = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = usableW / cols;
      for (let ri = 0; ri < block.rows.length; ri++) {
        const f = ri === 0 ? bold : font;
        const wrapped = Array.from({ length: cols }, (_, ci) => {
          const san = sanitizeWinAnsi(block.rows[ri][ci] ?? "");
          replacedChars += san.replacedCount;
          return wrapText(san.text, f, size, colW - 8);
        });
        const rowH = Math.max(1, ...wrapped.map((w) => w.length)) * lineH + 6;
        ensureSpace(rowH);
        for (let ci = 0; ci < cols; ci++) {
          const x = margin + ci * colW;
          page.drawRectangle({
            x,
            y: y - rowH,
            width: colW,
            height: rowH,
            borderColor: rgb(0.8, 0.84, 0.82),
            borderWidth: 0.5,
          });
          wrapped[ci].forEach((line, li) => {
            page.drawText(line, {
              x: x + 4,
              y: y - 4 - size - li * lineH,
              size,
              font: f,
              color: rgb(0.1, 0.14, 0.12),
            });
          });
        }
        y -= rowH;
      }
      y -= 8;
    }
  }

  const bytes = await doc.save();
  return { bytes, pageCount: doc.getPageCount(), replacedChars };
}
