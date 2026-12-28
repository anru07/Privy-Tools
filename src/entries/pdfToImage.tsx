import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfToImagePage } from "../pages/pdfToImage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfToImagePage />
  </StrictMode>,
);
