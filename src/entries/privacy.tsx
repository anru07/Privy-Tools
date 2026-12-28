import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PrivacyPage } from "../pages/privacy";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PrivacyPage />
  </StrictMode>,
);
