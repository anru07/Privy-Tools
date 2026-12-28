import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const headers = Object.fromEntries(
  readFileSync("public/_headers", "utf8")
    .trim()
    .split(/\r?\n\r?\n/)[0]
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [name, ...rest] = line.trim().split(":");
      return [name, rest.join(":").trim()];
    }),
);

const base = process.env.PRIVY_TOOLS_BASE?.trim() || "/";

const ocrCsp =
  "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export default defineConfig({
  base,
  plugins: [
    {
      name: "privy-ocr-route-csp",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          for (const [k, v] of Object.entries(headers)) {
            res.setHeader(k, v);
          }
          if (
            req.url &&
            (req.url.startsWith("/image-to-text") || req.url.startsWith("/ocr/"))
          ) {
            res.setHeader("Content-Security-Policy", ocrCsp);
          }
          if (req.url && req.url.startsWith("/ocr/")) {
            res.setHeader(
              "Cache-Control",
              "public, max-age=31536000, immutable",
            );
          }
          next();
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        toolsDirectory: resolve(import.meta.dirname, "tools/index.html"),
        toolsPdf: resolve(import.meta.dirname, "tools/pdf/index.html"),
        toolsImage: resolve(import.meta.dirname, "tools/image/index.html"),
        toolsDocument: resolve(import.meta.dirname, "tools/document/index.html"),
        toolsText: resolve(import.meta.dirname, "tools/text/index.html"),
        toolsDeveloper: resolve(
          import.meta.dirname,
          "tools/developer/index.html",
        ),
        toolsPrivacy: resolve(import.meta.dirname, "tools/privacy/index.html"),
        libraries: resolve(import.meta.dirname, "libraries/index.html"),
        wordCounter: resolve(import.meta.dirname, "word-counter/index.html"),
        jsonFormatter: resolve(import.meta.dirname, "json-formatter/index.html"),
        textCleanup: resolve(import.meta.dirname, "text-cleanup/index.html"),
        textCompare: resolve(import.meta.dirname, "text-compare/index.html"),
        csvConverter: resolve(import.meta.dirname, "csv-converter/index.html"),
        imageResizer: resolve(import.meta.dirname, "image-resizer/index.html"),
        imageConverter: resolve(
          import.meta.dirname,
          "image-converter/index.html",
        ),
        metadataRemover: resolve(
          import.meta.dirname,
          "metadata-remover/index.html",
        ),
        pdfMerger: resolve(import.meta.dirname, "pdf-merger/index.html"),
        pdfSplitter: resolve(import.meta.dirname, "pdf-splitter/index.html"),
        imageToPdf: resolve(import.meta.dirname, "image-to-pdf/index.html"),
        imageCompressor: resolve(
          import.meta.dirname,
          "image-compressor/index.html",
        ),
        imageCropper: resolve(import.meta.dirname, "image-cropper/index.html"),
        pdfPageRemover: resolve(
          import.meta.dirname,
          "pdf-page-remover/index.html",
        ),
        pdfRotator: resolve(import.meta.dirname, "pdf-rotator/index.html"),
        pdfPageReorder: resolve(
          import.meta.dirname,
          "pdf-page-reorder/index.html",
        ),
        pdfToImage: resolve(import.meta.dirname, "pdf-to-image/index.html"),
        pdfTextExtractor: resolve(
          import.meta.dirname,
          "pdf-text-extractor/index.html",
        ),
        pdfPageNumbers: resolve(
          import.meta.dirname,
          "pdf-page-numbers/index.html",
        ),
        qrCodeGenerator: resolve(
          import.meta.dirname,
          "qr-code-generator/index.html",
        ),
        pdfCompressor: resolve(
          import.meta.dirname,
          "pdf-compressor/index.html",
        ),
        photoSignatureResizer: resolve(
          import.meta.dirname,
          "photo-signature-resizer/index.html",
        ),
        imageToText: resolve(import.meta.dirname, "image-to-text/index.html"),
        pdfToWord: resolve(import.meta.dirname, "pdf-to-word/index.html"),
        wordToPdf: resolve(import.meta.dirname, "word-to-pdf/index.html"),
        excelToPdf: resolve(import.meta.dirname, "excel-to-pdf/index.html"),
        about: resolve(import.meta.dirname, "about/index.html"),
        privacy: resolve(import.meta.dirname, "privacy/index.html"),
        notFound: resolve(import.meta.dirname, "404.html"),
      },
    },
  },
});
