import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    "esbuild-plugin": "./src/esbuild-plugin.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
