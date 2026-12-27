import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ImageCompressorPage } from "../pages/imageCompressor";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ImageCompressorPage />
  </StrictMode>,
);
