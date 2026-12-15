import { defineConfig } from "@playwright/test";

// Runs against the production build: `npm run build` first.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4188" },
  webServer: { command: "npx vite preview --port 4188 --strictPort", url: "http://localhost:4188" },
});
