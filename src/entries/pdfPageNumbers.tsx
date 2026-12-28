import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfPageNumbersPage } from "../pages/pdfPageNumbers";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfPageNumbersPage />
  </StrictMode>,
);
