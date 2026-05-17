import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    "esbuild-plugin": "./src/esbuild-plugin.ts",
    "runtime/assets": "./src/runtime/assets.ts",
    "runtime/core": "./src/runtime/core.ts",
    "runtime/drag": "./src/runtime/drag.ts",
    "runtime/instances": "./src/runtime/instances.ts",
    "runtime/overlap": "./src/runtime/overlap.ts",
    "runtime/repeated-render": "./src/runtime/repeated-render.ts",
    "runtime/sound": "./src/runtime/sound.ts",
    "runtime/touch": "./src/runtime/touch.ts",
    "runtime/types": "./src/runtime/types.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
