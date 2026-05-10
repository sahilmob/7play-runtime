import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const packageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@7play\/core$/,
        replacement: path.resolve(packageDir, "../core/src/index.ts"),
      },
      {
        find: /^@7play\/core\/entity-tree$/,
        replacement: path.resolve(packageDir, "../core/src/entity-tree.ts"),
      },
      {
        find: /^@7play\/kaplay-runtime$/,
        replacement: path.resolve(packageDir, "../kaplay-runtime/src/index.ts"),
      },
      {
        find: /^@7play\/kaplay-runtime\/esbuild-plugin$/,
        replacement: path.resolve(packageDir, "../kaplay-runtime/src/esbuild-plugin.ts"),
      },
      {
        find: /^@7play\/language$/,
        replacement: path.resolve(packageDir, "../language/out/index.js"),
      },
      {
        find: /^@7play\/templates\/demo$/,
        replacement: path.resolve(packageDir, "../templates/src/demo.ts"),
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(packageDir, "src")}/`,
      },
      {
        find: /^@test\//,
        replacement: `${path.resolve(packageDir, "test")}/`,
      },
    ],
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
