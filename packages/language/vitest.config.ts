/*
 * For a detailed explanation regarding each configuration property and type check, visit:
 * https://vitest.dev/config/
 */
import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";

const packageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [tsconfigPaths({ ignoreConfigErrors: true })],
  test: {
    alias: [
      {
        find: /^@7play\/language$/,
        replacement: path.resolve(packageDir, "src/index.ts"),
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
    deps: {
      interopDefault: true,
    },
    include: ["**/*.test.ts"],
  },
});
