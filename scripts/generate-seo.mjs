import fs from "node:fs";
import path from "node:path";

/**
 * Generates sitemap.xml, updates robots.txt with Sitemap URL, and injects
 * <link rel="canonical"> into built HTML routes ONLY when PRIVY_TOOLS_ORIGIN
 * is explicitly provided (e.g. "https://example.org").
 */
const rawOrigin = process.env.PRIVY_TOOLS_ORIGIN?.trim() ?? "";
const distDir = path.resolve(process.cwd(), "dist");

if (!rawOrigin) {
  console.log(
    "PRIVY_TOOLS_ORIGIN not set; skipping sitemap.xml and canonical URL injection.",
  );
  process.exit(0);
}

let parsed;
try {
  parsed = new URL(rawOrigin);
} catch {
  throw new Error(`Invalid PRIVY_TOOLS_ORIGIN: "${rawOrigin}"`);
}
if (parsed.protocol !== "https:") {
  throw new Error(`PRIVY_TOOLS_ORIGIN must use https:// (got "${rawOrigin}")`);
}

const origin = parsed.origin + parsed.pathname.replace(/\/+$/, "");
const routes = [
  "/",
  "/tools/",
  "/tools/pdf/",
  "/tools/image/",
  "/tools/document/",
  "/tools/text/",
  "/tools/developer/",
  "/tools/privacy/",
  "/libraries/",
  "/word-counter/",
  "/json-formatter/",
  "/text-cleanup/",
  "/text-compare/",
  "/csv-converter/",
  "/image-resizer/",
  "/image-converter/",
  "/metadata-remover/",
  "/pdf-merger/",
  "/pdf-splitter/",
  "/image-to-pdf/",
  "/image-compressor/",
  "/image-cropper/",
  "/pdf-page-remover/",
  "/pdf-rotator/",
  "/pdf-page-reorder/",
  "/pdf-to-image/",
  "/pdf-text-extractor/",
  "/pdf-page-numbers/",
  "/qr-code-generator/",
  "/pdf-compressor/",
  "/photo-signature-resizer/",
  "/image-to-text/",
  "/pdf-to-word/",
  "/word-to-pdf/",
  "/excel-to-pdf/",
  "/about/",
  "/privacy/",
];

const urls = routes
  .map((route) => `  <url><loc>${origin}${route}</loc></url>`)
  .join("\n");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemap, "utf8");
fs.writeFileSync(
  path.join(distDir, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
  "utf8",
);

for (const route of routes) {
  const htmlFile =
    route === "/"
      ? path.join(distDir, "index.html")
      : path.join(distDir, route.slice(1), "index.html");
  if (!fs.existsSync(htmlFile)) continue;
  let html = fs.readFileSync(htmlFile, "utf8");
  const canonical = `<link rel="canonical" href="${origin}${route}" />`;
  html = html.replace(/<link rel="canonical"[^>]*>\s*/gi, "");
  html = html.replace("</head>", `    ${canonical}\n  </head>`);
  fs.writeFileSync(htmlFile, html, "utf8");
}

console.log(`Generated sitemap.xml, robots.txt, and canonical URLs for ${origin}`);
