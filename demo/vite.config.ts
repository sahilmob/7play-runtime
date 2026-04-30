import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const demoDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: demoDir,
  plugins: [react()],
  resolve: {
    alias: {
      "tsdown-starter/browser": path.resolve(demoDir, "../src/browser.ts"),
    },
  },
});
