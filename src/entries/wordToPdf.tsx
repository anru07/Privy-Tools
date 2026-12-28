import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { WordToPdfPage } from "../pages/wordToPdf";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WordToPdfPage />
  </StrictMode>,
);
