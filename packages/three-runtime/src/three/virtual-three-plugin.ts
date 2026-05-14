import type { Plugin } from "esbuild";

import { threeRuntimeModuleSources } from "../generated/three-runtime-sources";
import {
  BITECS_MODULE_ID,
  BITECS_ROOT_MODULE,
  THREE_ADDITIONS_PREFIX,
  THREE_MODULE_NAMESPACE,
  THREE_ROOT_MODULE,
} from "./three-module";
import { resolveRelativePosixImport } from "./posix-path";

export const createVirtualThreeJsPlugin = (): Plugin => ({
  name: "virtual-three",
  setup(build) {
    build.onResolve({ filter: /^three$/ }, () => ({
      path: THREE_ROOT_MODULE,
      namespace: THREE_MODULE_NAMESPACE,
    }));

    build.onResolve({ filter: /^three\/addons\/.+$/ }, (args) => ({
      path: `three/examples/jsm/${args.path.slice(THREE_ADDITIONS_PREFIX.length)}`,
      namespace: THREE_MODULE_NAMESPACE,
    }));

    build.onResolve({ filter: /^bitecs$/ }, (args) => {
      if (args.path !== BITECS_MODULE_ID) {
        return;
      }

      return {
        path: BITECS_ROOT_MODULE,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^\.\.?\//, namespace: THREE_MODULE_NAMESPACE }, (args) => ({
      path: resolveRelativePosixImport(args.importer, args.path),
      namespace: THREE_MODULE_NAMESPACE,
    }));

    build.onLoad({ filter: /.*/, namespace: THREE_MODULE_NAMESPACE }, (args) => {
      const contents = threeRuntimeModuleSources[args.path];
      if (contents === undefined) {
        throw new Error(`Missing local browser runtime source for ${args.path}`);
      }

      return {
        contents,
        loader: "js",
      };
    });
  },
});
