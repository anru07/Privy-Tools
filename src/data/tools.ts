import type { IconName } from "../components/Icons";

export type CategoryId =
  | "pdf"
  | "image"
  | "document"
  | "text"
  | "developer"
  | "privacy";

export interface CategoryDefinition {
  id: CategoryId;
  name: string;
  shortName: string;
  href: string;
  description: string;
  icon: IconName;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortDescription: string;
  category: CategoryId;
  categories: CategoryId[];
  status: "ready" | "planned";
  href: string;
  library: string;
  icon: IconName;
  featured: boolean;
  related: string[];
  keywords: string[];
}

export interface LibraryDefinition {
  id: string;
  name: string;
  version: string;
  license: string;
  deps: string;
  summary: string;
  sourceUrl: string;
  readmeUrl: string;
  exampleCode: string;
  toolHref: string;
  toolLabel: string;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: "pdf",
    name: "PDF Tools",
    shortName: "PDF",
    href: "/tools/pdf/",
    description:
      "Merge, split, convert, inspect, and organize PDF documents locally in your tab.",
    icon: "pdf",
  },
  {
    id: "image",
    name: "Image Tools",
    shortName: "Images",
    href: "/tools/image/",
    description:
      "Resize, convert, compress, crop, and strip metadata from PNG, JPEG, and WebP images.",
    icon: "image",
  },
  {
    id: "document",
    name: "Document Tools",
    shortName: "Documents",
    href: "/tools/document/",
    description:
      "Local document workflows including PDF text extraction, OCR, and office conversions.",
    icon: "document",
  },
  {
    id: "text",
    name: "Text Tools",
    shortName: "Text",
    href: "/tools/text/",
    description:
      "Count Unicode text, clean messy drafts, and compare revisions side by side.",
    icon: "text",
  },
  {
    id: "developer",
    name: "Developer Tools",
    shortName: "Developer",
    href: "/tools/developer/",
    description:
      "Validate and format strict RFC 8259 JSON and convert RFC 4180 CSV losslessly.",
    icon: "developer",
  },
  {
    id: "privacy",
    name: "Privacy Tools",
    shortName: "Privacy",
    href: "/tools/privacy/",
    description:
      "Inspect and remove hidden file metadata and process sensitive drafts offline.",
    icon: "privacy",
  },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: "word-counter",
    name: "Word & character counter",
    shortDescription:
      "Count words, Unicode grapheme clusters, lines, code points, and UTF-8 bytes locally in a Web Worker.",
    category: "text",
    categories: ["text"],
    status: "ready",
    href: "/word-counter/",
    library: "@privy-tools/text",
    icon: "text",
    featured: false,
    related: ["text-cleanup", "text-compare", "json-formatter"],
    keywords: [
      "word",
      "character",
      "unicode",
      "emoji",
      "grapheme",
      "bytes",
      "utf-8",
      "lines",
      "malayalam",
      "count",
    ],
  },
  {
    id: "json-formatter",
    name: "JSON formatter & validator",
    shortDescription:
      "Format, minify, and strictly validate RFC 8259 JSON with exact line/column errors and lossless large numbers.",
    category: "developer",
    categories: ["developer"],
    status: "ready",
    href: "/json-formatter/",
    library: "@privy-tools/json",
    icon: "developer",
    featured: false,
    related: ["csv-converter", "text-compare", "word-counter"],
    keywords: [
      "json",
      "format",
      "validate",
      "minify",
      "pretty",
      "lint",
      "bigint",
      "precision",
      "rfc 8259",
    ],
  },
  {
    id: "text-cleanup",
    name: "Text cleanup",
    shortDescription:
      "Trim whitespace, normalize line endings, collapse blank lines, deduplicate, and sort lines locally.",
    category: "text",
    categories: ["text"],
    status: "ready",
    href: "/text-cleanup/",
    library: "@privy-tools/text",
    icon: "text",
    featured: false,
    related: ["word-counter", "text-compare", "csv-converter"],
    keywords: ["trim", "whitespace", "cleanup", "deduplicate", "sort", "lines", "eol"],
  },
  {
    id: "text-compare",
    name: "Text comparison",
    shortDescription:
      "Compare two drafts line by line locally with accessible +/− markers and case/whitespace toggles.",
    category: "text",
    categories: ["text", "developer"],
    status: "ready",
    href: "/text-compare/",
    library: "@privy-tools/text",
    icon: "text",
    featured: false,
    related: ["text-cleanup", "word-counter", "json-formatter"],
    keywords: ["diff", "compare", "changes", "line", "side by side"],
  },
  {
    id: "csv-converter",
    name: "CSV converter",
    shortDescription:
      "Convert RFC 4180 CSV ↔ JSON locally with quoted fields, lossless IDs, and spreadsheet formula warnings.",
    category: "developer",
    categories: ["developer"],
    status: "ready",
    href: "/csv-converter/",
    library: "@privy-tools/csv",
    icon: "developer",
    featured: false,
    related: ["json-formatter", "text-cleanup", "word-counter"],
    keywords: ["csv", "tsv", "json", "convert", "table", "spreadsheet", "rfc 4180"],
  },
  {
    id: "image-resizer",
    name: "Image resizer",
    shortDescription:
      "Resize PNG, JPEG, and WebP locally by pixels, %, presets, or 2×/3×/4× conventional upscaling with fit/fill/stretch and batch export.",
    category: "image",
    categories: ["image"],
    status: "ready",
    href: "/image-resizer/",
    library: "@privy-tools/image",
    icon: "image",
    featured: true,
    related: ["image-converter", "metadata-remover"],
    keywords: ["image", "resize", "dimensions", "photo", "scale", "png", "jpeg", "webp"],
  },
  {
    id: "image-converter",
    name: "Image format converter",
    shortDescription:
      "Convert between PNG, JPEG, and WebP locally with quality controls and transparency warnings.",
    category: "image",
    categories: ["image"],
    status: "ready",
    href: "/image-converter/",
    library: "@privy-tools/image",
    icon: "image",
    featured: false,
    related: ["image-resizer", "metadata-remover"],
    keywords: ["image", "convert", "png", "jpeg", "webp", "format", "transparency"],
  },
  {
    id: "metadata-remover",
    name: "Metadata inspector & remover",
    shortDescription:
      "Inspect and losslessly strip EXIF, GPS, XMP, IPTC, comments, and PNG text chunks locally.",
    category: "privacy",
    categories: ["privacy", "image"],
    status: "ready",
    href: "/metadata-remover/",
    library: "@privy-tools/metadata",
    icon: "privacy",
    featured: false,
    related: ["image-resizer", "image-converter"],
    keywords: ["metadata", "exif", "gps", "xmp", "iptc", "strip", "privacy", "remove"],
  },
  {
    id: "pdf-merger",
    name: "PDF merger",
    shortDescription:
      "Combine multiple unencrypted PDF files into one document locally with reordering and page limits.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-merger/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: true,
    related: ["pdf-splitter", "metadata-remover"],
    keywords: ["pdf", "merge", "combine", "join", "document"],
  },
  {
    id: "pdf-splitter",
    name: "PDF splitter",
    shortDescription:
      "Extract selected page ranges (e.g. 1-3, 5) from a PDF locally with clear encrypted/corrupt errors.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-splitter/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: false,
    related: ["pdf-merger", "image-to-pdf", "metadata-remover"],
    keywords: ["pdf", "split", "extract", "pages", "document"],
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    shortDescription:
      "Combine multiple PNG, JPEG, or WebP images into one PDF with reordering, page size, orientation, and margins.",
    category: "pdf",
    categories: ["pdf", "image"],
    status: "ready",
    href: "/image-to-pdf/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: true,
    related: ["pdf-merger", "image-compressor", "image-resizer"],
    keywords: [
      "image",
      "pdf",
      "jpg to pdf",
      "png to pdf",
      "webp to pdf",
      "combine",
      "photos",
      "a4",
      "letter",
      "margin",
      "reorder",
    ],
  },
  {
    id: "image-compressor",
    name: "Image compressor",
    shortDescription:
      "Batch compress PNG, JPEG, and WebP by quality or target size (20 KB–1 MB presets or custom) with honest limit reporting.",
    category: "image",
    categories: ["image"],
    status: "ready",
    href: "/image-compressor/",
    library: "@privy-tools/image",
    icon: "image",
    featured: true,
    related: ["image-resizer", "image-converter", "metadata-remover"],
    keywords: [
      "compress",
      "shrink",
      "optimize",
      "reduce size",
      "batch",
      "jpeg",
      "webp",
      "png",
      "quality",
    ],
  },
  {
    id: "image-cropper",
    name: "Image cropper",
    shortDescription:
      "Crop PNG, JPEG, and WebP images locally with interactive drag selection, aspect-ratio presets, and live preview.",
    category: "image",
    categories: ["image"],
    status: "ready",
    href: "/image-cropper/",
    library: "@privy-tools/image",
    icon: "image",
    featured: false,
    related: ["image-resizer", "image-compressor", "image-converter"],
    keywords: [
      "crop",
      "trim",
      "cut",
      "aspect ratio",
      "square",
      "16:9",
      "4:3",
      "1:1",
      "image",
      "photo",
    ],
  },
  {
    id: "pdf-page-remover",
    name: "PDF page remover",
    shortDescription:
      "Preview PDF page thumbnails, select one or more pages to delete, and download the cleaned PDF locally.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-page-remover/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: false,
    related: ["pdf-splitter", "pdf-page-reorder", "pdf-rotator"],
    keywords: ["pdf", "remove", "delete", "pages", "drop", "clean", "thumbnail"],
  },
  {
    id: "pdf-rotator",
    name: "PDF rotator",
    shortDescription:
      "Rotate individual or all PDF pages by 90°, 180°, or 270° with live thumbnail previews before saving.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-rotator/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: false,
    related: ["pdf-page-reorder", "pdf-page-remover", "pdf-merger"],
    keywords: ["pdf", "rotate", "orientation", "landscape", "portrait", "90", "180"],
  },
  {
    id: "pdf-page-reorder",
    name: "PDF page reorder",
    shortDescription:
      "Rearrange PDF pages with thumbnail previews using keyboard-accessible move buttons and drag-and-drop.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-page-reorder/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: false,
    related: ["pdf-page-remover", "pdf-rotator", "pdf-merger"],
    keywords: ["pdf", "reorder", "rearrange", "organize", "sort", "pages", "move"],
  },
  {
    id: "pdf-to-image",
    name: "PDF to image",
    shortDescription:
      "Render selected or all PDF pages to PNG or JPEG images locally with resolution presets and batch download.",
    category: "pdf",
    categories: ["pdf", "image"],
    status: "ready",
    href: "/pdf-to-image/",
    library: "@privy-tools/pdf",
    icon: "image",
    featured: false,
    related: ["image-to-pdf", "pdf-text-extractor", "image-compressor"],
    keywords: ["pdf", "image", "png", "jpg", "jpeg", "render", "convert", "dpi", "export"],
  },
  {
    id: "pdf-text-extractor",
    name: "PDF text extractor",
    shortDescription:
      "Extract selectable text from PDFs locally with copy, .txt download, and scanned-PDF detection for OCR guidance.",
    category: "document",
    categories: ["document", "pdf", "text"],
    status: "ready",
    href: "/pdf-text-extractor/",
    library: "@privy-tools/pdf",
    icon: "document",
    featured: false,
    related: ["pdf-to-image", "word-counter", "text-cleanup"],
    keywords: ["pdf", "text", "extract", "copy", "txt", "scanned", "ocr", "document"],
  },
  {
    id: "pdf-page-numbers",
    name: "Add PDF page numbers",
    shortDescription:
      "Stamp clean vector page numbers onto any PDF with 6 position presets, custom formats, and cover-page skipping.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-page-numbers/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: false,
    related: ["pdf-merger", "pdf-page-reorder", "pdf-rotator"],
    keywords: ["pdf", "page numbers", "footer", "header", "stamp", "paginate", "number"],
  },
  {
    id: "qr-code-generator",
    name: "QR code generator",
    shortDescription:
      "Create crisp QR codes for URLs, text, and Wi-Fi networks locally with PNG and vector SVG downloads.",
    category: "developer",
    categories: ["developer", "privacy"],
    status: "ready",
    href: "/qr-code-generator/",
    library: "@privy-tools/qr",
    icon: "developer",
    featured: false,
    related: ["json-formatter", "text-cleanup", "metadata-remover"],
    keywords: ["qr", "qrcode", "barcode", "wifi", "url", "svg", "png", "generator"],
  },
  {
    id: "pdf-compressor",
    name: "PDF compressor",
    shortDescription:
      "Optimize PDF size locally with lossless object-stream mode or optional scanned-PDF compression with honest savings checks.",
    category: "pdf",
    categories: ["pdf"],
    status: "ready",
    href: "/pdf-compressor/",
    library: "@privy-tools/pdf",
    icon: "pdf",
    featured: true,
    related: ["pdf-merger", "pdf-splitter", "image-compressor"],
    keywords: ["pdf", "compress", "reduce size", "shrink", "optimize", "scanned", "lossless"],
  },
  {
    id: "photo-signature-resizer",
    name: "Photo & signature resizer",
    shortDescription:
      "Crop and resize application photos and signatures to your own editable pixel dimensions and max KB limit locally.",
    category: "image",
    categories: ["image"],
    status: "ready",
    href: "/photo-signature-resizer/",
    library: "@privy-tools/image",
    icon: "image",
    featured: false,
    related: ["image-resizer", "image-compressor", "image-cropper"],
    keywords: ["photo", "signature", "passport", "application", "kb", "resize", "crop", "id"],
  },
  {
    id: "image-to-text",
    name: "Image to text (OCR)",
    shortDescription:
      "Extract text from images locally with self-hosted WebAssembly Tesseract OCR (English, Malayalam, Hindi) — zero CDN or uploads.",
    category: "document",
    categories: ["document", "image", "text"],
    status: "ready",
    href: "/image-to-text/",
    library: "tesseract.js",
    icon: "document",
    featured: true,
    related: ["pdf-text-extractor", "word-counter", "text-cleanup"],
    keywords: ["ocr", "image to text", "scan", "malayalam", "hindi", "english", "extract", "wasm"],
  },
  {
    id: "pdf-to-word",
    name: "PDF to Word (.docx)",
    shortDescription:
      "Convert selectable PDF text into an editable Word (.docx) document with detected headings, lists, and honest layout notes.",
    category: "document",
    categories: ["document", "pdf"],
    status: "ready",
    href: "/pdf-to-word/",
    library: "docx",
    icon: "document",
    featured: false,
    related: ["pdf-text-extractor", "word-to-pdf", "image-to-text"],
    keywords: ["pdf to word", "docx", "editable", "convert", "document", "writer"],
  },
  {
    id: "word-to-pdf",
    name: "Word to PDF (.docx)",
    shortDescription:
      "Preview .docx documents safely with ZIP-bomb checks and export vector or shaped Unicode PDFs (Malayalam, Hindi, Arabic, CJK) locally.",
    category: "document",
    categories: ["document", "pdf"],
    status: "ready",
    href: "/word-to-pdf/",
    library: "mammoth",
    icon: "document",
    featured: false,
    related: ["pdf-to-word", "excel-to-pdf", "pdf-merger"],
    keywords: ["word to pdf", "docx to pdf", "convert", "preview", "document"],
  },
  {
    id: "excel-to-pdf",
    name: "Excel to PDF (.xlsx)",
    shortDescription:
      "Convert Excel (.xlsx) sheets to PDF tables with sheet selection, layout controls, ZIP-bomb checks, and shaped Unicode support.",
    category: "document",
    categories: ["document", "pdf"],
    status: "ready",
    href: "/excel-to-pdf/",
    library: "read-excel-file",
    icon: "document",
    featured: false,
    related: ["csv-converter", "word-to-pdf", "pdf-merger"],
    keywords: ["excel to pdf", "xlsx to pdf", "spreadsheet", "table", "sheet", "convert"],
  },
];

export const LIBRARIES: LibraryDefinition[] = [
  {
    id: "text",
    name: "@privy-tools/text",
    version: "0.2.0",
    license: "MIT",
    deps: "0 runtime deps",
    summary:
      "Zero-dependency Unicode counter, text-cleanup utilities, and bounded line-by-line diff engine.",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/text",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/text/README.md",
    exampleCode: `import { countText, cleanupText } from "@privy-tools/text";
const stats = countText("Hello 👍🏽");
const clean = cleanupText("  a  \\n\\n\\na");`,
    toolHref: "/tools/text/",
    toolLabel: "Browse Text tools",
  },
  {
    id: "json",
    name: "@privy-tools/json",
    version: "0.1.0",
    license: "MIT",
    deps: "0 runtime deps",
    summary:
      "Strict RFC 8259 JSON parser, validator, formatter, and minifier with lossless raw numbers and exact error positions.",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/json",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/json/README.md",
    exampleCode: `import { formatJson } from "@privy-tools/json";
const res = formatJson('{"id":90071992547409931234567890}');`,
    toolHref: "/json-formatter/",
    toolLabel: "Open JSON Formatter",
  },
  {
    id: "csv",
    name: "@privy-tools/csv",
    version: "0.1.0",
    license: "MIT",
    deps: "0 runtime deps",
    summary:
      "Zero-dependency RFC 4180 CSV parser, lossless CSV ↔ JSON converter, and spreadsheet formula-injection detector.",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/csv",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/csv/README.md",
    exampleCode: `import { csvToJson, isFormulaRisk } from "@privy-tools/csv";
const res = csvToJson("id,note\\n007,=SUM(A1:A2)");`,
    toolHref: "/csv-converter/",
    toolLabel: "Open CSV Converter",
  },
  {
    id: "image",
    name: "@privy-tools/image",
    version: "0.3.0",
    license: "MIT",
    deps: "0 runtime deps",
    summary:
      "Zero-dependency magic-byte image sniffing, size/dimension guards, aspect-ratio resize math, and naming helpers.",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/image",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/image/README.md",
    exampleCode: `import { computeResizeDimensions } from "@privy-tools/image";
computeResizeDimensions({ width: 2400, height: 1600 }, { width: 1200 });`,
    toolHref: "/tools/image/",
    toolLabel: "Browse Image tools",
  },
  {
    id: "metadata",
    name: "@privy-tools/metadata",
    version: "0.1.0",
    license: "MIT",
    deps: "0 runtime deps",
    summary:
      "Zero-dependency binary metadata inspector and lossless stripper for JPEG, PNG, and WebP containers.",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/metadata",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/metadata/README.md",
    exampleCode: `import { inspectMetadata, stripMetadata } from "@privy-tools/metadata";
const cleaned = stripMetadata(bytes, { keepColorProfile: true });`,
    toolHref: "/metadata-remover/",
    toolLabel: "Open Metadata Remover",
  },
  {
    id: "pdf",
    name: "@privy-tools/pdf",
    version: "0.5.0",
    license: "MIT",
    deps: "peer: pdf-lib",
    summary:
      "Typed PDF inspection, bounded page-range parsing, merge, and split wrapper built on pdf-lib (MIT).",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/pdf",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/pdf/README.md",
    exampleCode: `import { parsePageRanges, mergePdfs } from "@privy-tools/pdf";
const pages = parsePageRanges("1-3, 5", 8, 500);`,
    toolHref: "/tools/pdf/",
    toolLabel: "Browse PDF tools",
  },
  {
    id: "qr",
    name: "@privy-tools/qr",
    version: "0.1.0",
    license: "MIT",
    deps: "peer: qrcode",
    summary:
      "Typed QR code SVG generator and Wi-Fi payload formatter with validation and length bounds (built on MIT qrcode).",
    sourceUrl: "https://github.com/anru07/Privy-Tools/tree/feature/local-text-tools/packages/qr",
    readmeUrl: "https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/packages/qr/README.md",
    exampleCode: `import { generateQrSvg, buildWifiPayload } from "@privy-tools/qr";
const wifi = buildWifiPayload({ ssid: "Home", password: "secret" });
const res = await generateQrSvg(wifi, { width: 320 });`,
    toolHref: "/qr-code-generator/",
    toolLabel: "Open QR Code Generator",
  },
];

export function getCategory(id: CategoryId): CategoryDefinition {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function getToolsByCategory(categoryId: CategoryId): ToolDefinition[] {
  return TOOLS.filter(
    (t) => t.status === "ready" && t.categories.includes(categoryId),
  );
}

export function getFeaturedTools(): ToolDefinition[] {
  return TOOLS.filter((t) => t.status === "ready" && t.featured).slice(0, 6);
}

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.id === id);
}

export function getRelatedTools(toolId: string): ToolDefinition[] {
  const tool = getToolById(toolId);
  if (!tool) return [];
  return tool.related
    .map((id) => getToolById(id))
    .filter((t): t is ToolDefinition => Boolean(t && t.status === "ready"));
}

export function filterTools(
  query: string,
  category: CategoryId | "all",
): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  return TOOLS.filter((tool) => {
    if (tool.status !== "ready") return false;
    if (category !== "all" && !tool.categories.includes(category)) return false;
    if (!q) return true;
    const haystack = [
      tool.name,
      tool.shortDescription,
      ...tool.categories,
      tool.library,
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
