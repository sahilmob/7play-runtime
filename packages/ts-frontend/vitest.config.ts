import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const packageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@7play\/ts-frontend$/,
        replacement: path.resolve(packageDir, "src/index.ts"),
      },
      {
        find: /^@7play\/ts-frontend\/browser$/,
        replacement: path.resolve(packageDir, "src/browser.ts"),
      },
      {
        find: /^@7play\/ts-frontend\/esbuild$/,
        replacement: path.resolve(packageDir, "src/esbuild.ts"),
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
    testTimeout: 15000,
  },
});
