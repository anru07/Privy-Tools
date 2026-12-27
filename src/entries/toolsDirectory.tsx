import { createRoot } from "react-dom/client";
import type { CategoryId } from "../data/tools";
import { ToolsDirectoryPage } from "../pages/toolsDirectory";

const root = document.getElementById("root")!;
const initialCategory = (root.dataset.category as CategoryId | "all") || "all";

createRoot(root).render(
  <ToolsDirectoryPage initialCategory={initialCategory} />,
);
