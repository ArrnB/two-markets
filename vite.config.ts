import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./", // works from any folder, including GitHub Pages
  plugins: [react()],
  test: { include: ["tests/**/*.test.ts"] },
});
