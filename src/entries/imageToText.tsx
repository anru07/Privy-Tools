import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ImageToTextPage } from "../pages/imageToText";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ImageToTextPage />
  </StrictMode>,
);
