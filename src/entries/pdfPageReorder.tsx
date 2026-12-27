import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PdfPageReorderPage } from "../pages/pdfPageReorder";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PdfPageReorderPage />
  </StrictMode>,
);
