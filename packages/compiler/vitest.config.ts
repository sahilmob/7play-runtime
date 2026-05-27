import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const compilerVitestDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@7play\/core$/,
        replacement: path.resolve(compilerVitestDir, "../core/src/index.ts"),
      },
      {
        find: /^@7play\/core\/entity-tree$/,
        replacement: path.resolve(compilerVitestDir, "../core/src/entity-tree.ts"),
      },
      {
        find: /^@7play\/kaplay-runtime$/,
        replacement: path.resolve(compilerVitestDir, "../kaplay-runtime/src/index.ts"),
      },
      {
        find: /^@7play\/kaplay-runtime\/esbuild-plugin$/,
        replacement: path.resolve(compilerVitestDir, "../kaplay-runtime/src/esbuild-plugin.ts"),
      },
      {
        find: /^@7play\/ts-frontend$/,
        replacement: path.resolve(compilerVitestDir, "../ts-frontend/dist/index.mjs"),
      },
      {
        find: /^@7play\/three-runtime$/,
        replacement: path.resolve(compilerVitestDir, "../three-runtime/src/index.ts"),
      },
      {
        find: /^@7play\/three-runtime\/esbuild-plugin$/,
        replacement: path.resolve(compilerVitestDir, "../three-runtime/src/esbuild-plugin.ts"),
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(compilerVitestDir, "src")}/`,
      },
      {
        find: /^@test\//,
        replacement: `${path.resolve(compilerVitestDir, "test")}/`,
      },
    ],
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
