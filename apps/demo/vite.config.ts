import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

const demoDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: demoDir,
  plugins: [react()],
  optimizeDeps: {
    exclude: ["@7play/api", "@7play/compiler", "@7play/ts-frontend"],
  },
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
        find: /^@7play\/ts-frontend$/,
        replacement: path.resolve(demoDir, "../../packages/ts-frontend/src/index.ts"),
      },
      {
        find: /^@7play\/ts-frontend\/native-view$/,
        replacement: path.resolve(demoDir, "../../packages/ts-frontend/src/native-view/index.ts"),
      },
      {
        find: /^@7play\/ts-frontend\/runtime-types$/,
        replacement: path.resolve(demoDir, "../../packages/ts-frontend/src/runtime-types.ts"),
      },
      {
        find: /^@7play\/language-service$/,
        replacement: path.resolve(demoDir, "../../packages/language-service/src/index.ts"),
      },
      {
        find: /^@7play\/language-service\/browser$/,
        replacement: path.resolve(demoDir, "../../packages/language-service/src/service.ts"),
      },
      {
        find: /^@7play\/templates\/demo$/,
        replacement: path.resolve(demoDir, "../../packages/templates/src/demo.ts"),
      },
    ],
    tsconfigPaths: true,
  },
});
