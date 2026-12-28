import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfCompressorPage } from "../pages/pdfCompressor";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfCompressorPage />
  </StrictMode>,
);
