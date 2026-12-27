import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfPageRemoverPage } from "../pages/pdfPageRemover";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfPageRemoverPage />
  </StrictMode>,
);
