import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const packageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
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
  },
});
