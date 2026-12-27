import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
  },
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    {
      name: "desktop",
      use: { viewport: { width: 1366, height: 900 }, colorScheme: "light" },
    },
    {
      name: "mobile",
      use: { viewport: { width: 360, height: 800 }, colorScheme: "dark" },
    },
  ],
});
