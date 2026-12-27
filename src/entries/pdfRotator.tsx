import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfRotatorPage } from "../pages/pdfRotator";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfRotatorPage />
  </StrictMode>,
);
