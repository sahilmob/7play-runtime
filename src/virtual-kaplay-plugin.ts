import type { Plugin } from "esbuild";

import {
  KAPLAY_MODULE_ID,
  KAPLAY_MODULE_NAMESPACE,
} from "./kaplay-module";
import { kaplayModuleSource } from "./generated/kaplay-source";

export const createVirtualKaplayPlugin = (): Plugin => ({
  name: "virtual-kaplay",
  setup(build) {
    build.onResolve({ filter: /^kaplay$/ }, (args) => {
      if (args.path !== KAPLAY_MODULE_ID) {
        return;
      }

      return {
        path: KAPLAY_MODULE_ID,
        namespace: KAPLAY_MODULE_NAMESPACE,
      };
    });

    build.onLoad(
      { filter: /^kaplay$/, namespace: KAPLAY_MODULE_NAMESPACE },
      () => ({
        contents: kaplayModuleSource,
        loader: "js",
      }),
    );
  },
});
