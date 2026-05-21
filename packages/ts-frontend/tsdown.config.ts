import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    browser: "./src/browser.ts",
    esbuild: "./src/esbuild.ts",
    "native-view": "./src/native-view/index.ts",
    "runtime-types": "./src/runtime-types.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
