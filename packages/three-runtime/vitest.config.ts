import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const threeRuntimePackageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@\//,
        replacement: `${path.resolve(threeRuntimePackageDir, "src")}/`,
      },
      {
        find: /^@test\//,
        replacement: `${path.resolve(threeRuntimePackageDir, "test")}/`,
      },
    ],
  },
  test: {
    environment: "node",
  },
});
