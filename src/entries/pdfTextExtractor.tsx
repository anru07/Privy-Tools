import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfTextExtractorPage } from "../pages/pdfTextExtractor";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfTextExtractorPage />
  </StrictMode>,
);
