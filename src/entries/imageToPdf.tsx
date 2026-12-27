import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ImageToPdfPage } from "../pages/imageToPdf";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ImageToPdfPage />
  </StrictMode>,
);
