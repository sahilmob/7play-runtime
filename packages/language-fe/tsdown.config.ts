import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    "native-view": "./src/native-view/index.ts",
    "runtime-types": "./src/runtime-types.ts",
    "generated/runtime-types-source": "./src/generated/runtime-types-source.generated.ts",
  },
  dts: true,
  exports: true,
  deps: {
    skipNodeModulesBundle: true,
  },
});
