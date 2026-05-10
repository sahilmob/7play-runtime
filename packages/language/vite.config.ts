import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const packageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [tsconfigPaths({ ignoreConfigErrors: true })],
  build: {
    lib: {
      entry: path.resolve(packageDir, "src/index.ts"),
      formats: ["es"],
      fileName: () => "index.js",
    },
    outDir: "out",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [
        "langium",
        "langium/generate",
        "langium/lsp",
        "langium/test",
        "vscode-languageserver-types",
      ],
    },
  },
});
