import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const tsFrontendPackageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@7play\/language-fe$/,
        replacement: path.resolve(tsFrontendPackageDir, "src/index.ts"),
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(tsFrontendPackageDir, "src")}/`,
      },
      {
        find: /^@test\//,
        replacement: `${path.resolve(tsFrontendPackageDir, "test")}/`,
      },
    ],
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    testTimeout: 15000,
  },
});
