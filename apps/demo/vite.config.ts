import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

const demoDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: demoDir,
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: /^@7play\/api$/,
        replacement: path.resolve(demoDir, "../../packages/api/src/index.ts"),
      },
      {
        find: /^@7play\/api\/browser$/,
        replacement: path.resolve(demoDir, "../../packages/api/src/browser.ts"),
      },
      {
        find: /^@7play\/api\/esbuild$/,
        replacement: path.resolve(demoDir, "../../packages/api/src/esbuild.ts"),
      },
      {
        find: /^@7play\/language$/,
        replacement: path.resolve(demoDir, "../../packages/language/src/index.ts"),
      },
      {
        find: /^@7play\/compiler$/,
        replacement: path.resolve(demoDir, "../../packages/compiler/src/index.ts"),
      },
      {
        find: /^@7play\/compiler\/browser$/,
        replacement: path.resolve(demoDir, "../../packages/compiler/src/browser.ts"),
      },
      {
        find: /^@7play\/compiler\/esbuild$/,
        replacement: path.resolve(demoDir, "../../packages/compiler/src/esbuild.ts"),
      },
      {
        find: /^@7play\/templates\/demo$/,
        replacement: path.resolve(demoDir, "../../packages/templates/src/demo.ts"),
      },
      {
        find: /^@7play\/templates\/demo-3d$/,
        replacement: path.resolve(demoDir, "../../packages/templates/src/demo-3d.ts"),
      },
    ],
    tsconfigPaths: true,
  },
});
