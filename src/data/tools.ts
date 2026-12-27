export type ToolCategory = "All" | "Text" | "Developer" | "Image" | "PDF";

export interface ToolDefinition {
  id: string;
  name: string;
  shortDescription: string;
  category: Exclude<ToolCategory, "All">;
  status: "ready" | "planned";
  href?: string;
  library?: string;
  keywords: string[];
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  "All",
  "Text",
  "Developer",
  "Image",
  "PDF",
];

export const TOOLS: ToolDefinition[] = [
  {
    id: "word-counter",
    name: "Word & character counter",
    shortDescription:
      "Count words, Unicode grapheme clusters, lines, code points, and UTF-8 bytes locally in a Web Worker.",
    category: "Text",
    status: "ready",
    href: "/word-counter/",
    library: "@privy-tools/text",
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
      "text",
      "count",
    ],
  },
  {
    id: "json-formatter",
    name: "JSON formatter & validator",
    shortDescription:
      "Format, minify, and strictly validate RFC 8259 JSON with exact line/column errors and lossless large numbers.",
    category: "Developer",
    status: "ready",
    href: "/json-formatter/",
    library: "@privy-tools/json",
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
      "developer",
    ],
  },
  {
    id: "text-cleanup",
    name: "Text cleanup",
    shortDescription:
      "Trim whitespace, normalize line endings, collapse blank lines, and deduplicate lines locally in a Web Worker.",
    category: "Text",
    status: "ready",
    href: "/text-cleanup/",
    library: "@privy-tools/text",
    keywords: [
      "text",
      "trim",
      "whitespace",
      "cleanup",
      "deduplicate",
      "sort",
      "lines",
      "eol",
    ],
  },
  {
    id: "text-compare",
    name: "Text comparison",
    shortDescription:
      "Compare two drafts line by line locally with accessible +/− markers, case/whitespace toggles, and diff counts.",
    category: "Text",
    status: "ready",
    href: "/text-compare/",
    library: "@privy-tools/text",
    keywords: ["diff", "compare", "text", "changes", "line", "side by side"],
  },
  {
    id: "csv-converter",
    name: "CSV converter",
    shortDescription:
      "Convert RFC 4180 CSV ↔ JSON locally with quoted fields, lossless IDs, and spreadsheet formula warnings.",
    category: "Developer",
    status: "ready",
    href: "/csv-converter/",
    library: "@privy-tools/csv",
    keywords: ["csv", "tsv", "json", "convert", "table", "spreadsheet", "rfc 4180"],
  },
  {
    id: "image-resizer",
    name: "Image resizer",
    shortDescription:
      "Resize PNG, JPEG, and WebP images locally with aspect-ratio lock, orientation handling, and pixel limits.",
    category: "Image",
    status: "ready",
    href: "/image-resizer/",
    library: "@privy-tools/image",
    keywords: ["image", "resize", "dimensions", "photo", "scale", "png", "jpeg", "webp"],
  },
  {
    id: "image-converter",
    name: "Image format converter",
    shortDescription:
      "Convert between PNG, JPEG, and WebP locally with quality sliders and transparency warnings.",
    category: "Image",
    status: "ready",
    href: "/image-converter/",
    library: "@privy-tools/image",
    keywords: ["image", "convert", "png", "jpeg", "webp", "format", "transparency"],
  },
  {
    id: "metadata-remover",
    name: "Metadata inspector & remover",
    shortDescription:
      "Inspect and losslessly strip EXIF, GPS, XMP, IPTC, comments, and PNG text chunks locally inside a Web Worker.",
    category: "Image",
    status: "ready",
    href: "/metadata-remover/",
    library: "@privy-tools/metadata",
    keywords: ["metadata", "exif", "gps", "xmp", "strip", "privacy", "remove", "image"],
  },
  {
    id: "pdf-merger",
    name: "PDF merger",
    shortDescription:
      "Combine multiple unencrypted PDF files into one document locally with reordering and page limits.",
    category: "PDF",
    status: "ready",
    href: "/pdf-merger/",
    library: "@privy-tools/pdf",
    keywords: ["pdf", "merge", "combine", "join", "document"],
  },
  {
    id: "pdf-splitter",
    name: "PDF splitter",
    shortDescription:
      "Extract selected page ranges (e.g. 1-3, 5) from a PDF locally with clear encrypted/corrupt errors.",
    category: "PDF",
    status: "ready",
    href: "/pdf-splitter/",
    library: "@privy-tools/pdf",
    keywords: ["pdf", "split", "extract", "pages", "document"],
  },
];

export interface LibraryDefinition {
  name: string;
  summary: string;
  meta: string;
  toolHref: string;
  toolLabel: string;
}

export const LIBRARIES: LibraryDefinition[] = [
  {
    name: "@privy-tools/text",
    summary:
      "Zero-dependency Unicode counter, text-cleanup utilities, and bounded line-by-line diff engine.",
    meta: "MIT · 0 runtime deps",
    toolHref: "/word-counter/",
    toolLabel: "Used in Text tools",
  },
  {
    name: "@privy-tools/json",
    summary:
      "Strict RFC 8259 JSON parser, validator, formatter, and minifier with lossless raw numbers and exact error positions.",
    meta: "MIT · 0 runtime deps",
    toolHref: "/json-formatter/",
    toolLabel: "Used in JSON Formatter",
  },
  {
    name: "@privy-tools/csv",
    summary:
      "Zero-dependency RFC 4180 CSV parser, lossless CSV ↔ JSON converter, and spreadsheet formula-injection detector.",
    meta: "MIT · 0 runtime deps",
    toolHref: "/csv-converter/",
    toolLabel: "Used in CSV Converter",
  },
  {
    name: "@privy-tools/image",
    summary:
      "Zero-dependency magic-byte image sniffing, size/dimension guards, aspect-ratio resize math, and naming helpers.",
    meta: "MIT · 0 runtime deps",
    toolHref: "/image-resizer/",
    toolLabel: "Used in Image tools",
  },
  {
    name: "@privy-tools/metadata",
    summary:
      "Zero-dependency binary metadata inspector and lossless stripper for JPEG, PNG, and WebP containers.",
    meta: "MIT · 0 runtime deps",
    toolHref: "/metadata-remover/",
    toolLabel: "Used in Metadata Remover",
  },
  {
    name: "@privy-tools/pdf",
    summary:
      "Typed PDF inspection, page-range parsing, merge, and split library built on pdf-lib (MIT) with strict bounds.",
    meta: "MIT · peer: pdf-lib",
    toolHref: "/pdf-merger/",
    toolLabel: "Used in PDF tools",
  },
];

export function filterTools(
  query: string,
  category: ToolCategory,
): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  return TOOLS.filter((tool) => {
    if (category !== "All" && tool.category !== category) return false;
    if (!q) return true;
    const haystack = [
      tool.name,
      tool.shortDescription,
      tool.category,
      tool.library ?? "",
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
