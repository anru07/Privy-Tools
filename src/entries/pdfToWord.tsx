import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfToWordPage } from "../pages/pdfToWord";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfToWordPage />
  </StrictMode>,
);
