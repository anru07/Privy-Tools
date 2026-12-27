import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ImageCropperPage } from "../pages/imageCropper";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ImageCropperPage />
  </StrictMode>,
);
