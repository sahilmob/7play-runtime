import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const templatesPackageDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@7play\/templates$/,
        replacement: path.resolve(templatesPackageDir, "src/index.ts"),
      },
      {
        find: /^@7play\/templates\/demo$/,
        replacement: path.resolve(templatesPackageDir, "src/demo.ts"),
      },
      {
        find: /^@7play\/ts-frontend$/,
        replacement: path.resolve(templatesPackageDir, "../ts-frontend/dist/index.mjs"),
      },
    ],
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
