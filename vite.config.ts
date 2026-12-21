import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
const headers = Object.fromEntries(
  readFileSync("public/_headers", "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [name, ...rest] = line.trim().split(":");
      return [name, rest.join(":").trim()];
    }),
);
export default defineConfig({ preview: { headers } });
