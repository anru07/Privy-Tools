import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QrCodeGeneratorPage } from "../pages/qrCodeGenerator";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QrCodeGeneratorPage />
  </StrictMode>,
);
