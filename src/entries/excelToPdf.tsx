import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ExcelToPdfPage } from "../pages/excelToPdf";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ExcelToPdfPage />
  </StrictMode>,
);
