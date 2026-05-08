import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    browser: "./src/browser.ts",
    esbuild: "./src/esbuild.ts",
    "normalize-systems": "./src/normalize-systems.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
