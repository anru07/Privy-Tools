import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PhotoSignatureResizerPage } from "../pages/photoSignatureResizer";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PhotoSignatureResizerPage />
  </StrictMode>,
);
