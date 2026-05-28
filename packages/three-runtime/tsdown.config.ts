import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    "esbuild-plugin": "./src/esbuild-plugin.ts",
    "runtime/assets": "./src/runtime/assets.ts",
    "runtime/composition": "./src/runtime/composition.ts",
    "runtime/core": "./src/runtime/core.ts",
    "runtime/drag": "./src/runtime/drag.ts",
    "runtime/instances": "./src/runtime/instances.ts",
    "runtime/keyboard-input": "./src/runtime/keyboard-input.ts",
    "runtime/move-intent": "./src/runtime/move-intent.ts",
    "runtime/overlap": "./src/runtime/overlap.ts",
    "runtime/pointer-input": "./src/runtime/pointer-input.ts",
    "runtime/repeated-render": "./src/runtime/repeated-render.ts",
    "runtime/sound": "./src/runtime/sound.ts",
    "runtime/types": "./src/runtime/types.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
