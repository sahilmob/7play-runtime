import type { Plugin } from "esbuild";

import { threeRuntimeModuleSources } from "../generated/three-runtime-sources";
import { threeRuntimeTsSources } from "../generated/runtime-sources";
import {
  BITECS_MODULE_ID,
  BITECS_ROOT_MODULE,
  POPMOTION_MODULE_ID,
  POPMOTION_ROOT_MODULE,
  RXJS_MODULE_ID,
  RXJS_ROOT_MODULE,
  THREE_ADDITIONS_PREFIX,
  THREE_MESH_BVH_MODULE_ID,
  THREE_MESH_BVH_ROOT_MODULE,
  THREE_RUNTIME_LIB_PREFIX,
  THREE_RUNTIME_PREFIX,
  THREE_MODULE_NAMESPACE,
  THREE_ROOT_MODULE,
  TROIKA_THREE_TEXT_MODULE_ID,
  TROIKA_THREE_TEXT_ROOT_MODULE,
} from "./three-module";
import { resolveRelativePosixImport } from "./posix-path";

const resolveVirtualTsImporter = (importer: string): string => {
  if (
    (importer.startsWith(THREE_RUNTIME_PREFIX) || importer.startsWith(THREE_RUNTIME_LIB_PREFIX)) &&
    threeRuntimeTsSources[`${importer}/index`] !== undefined
  ) {
    return `${importer}/index`;
  }

  return importer;
};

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

    build.onResolve({ filter: /^three-mesh-bvh$/ }, (args) => {
      if (args.path !== THREE_MESH_BVH_MODULE_ID) {
        return;
      }

      return {
        path: THREE_MESH_BVH_ROOT_MODULE,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^troika-three-text$/ }, (args) => {
      if (args.path !== TROIKA_THREE_TEXT_MODULE_ID) {
        return;
      }

      return {
        path: TROIKA_THREE_TEXT_ROOT_MODULE,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^rxjs$/ }, (args) => {
      if (args.path !== RXJS_MODULE_ID) {
        return;
      }

      return {
        path: RXJS_ROOT_MODULE,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^popmotion$/ }, (args) => {
      if (args.path !== POPMOTION_MODULE_ID) {
        return;
      }

      return {
        path: POPMOTION_ROOT_MODULE,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^@7play\/three-runtime\/(?:runtime|lib)(?:\/.+)?$/ }, (args) => {
      if (
        !args.path.startsWith(THREE_RUNTIME_PREFIX) &&
        !args.path.startsWith(THREE_RUNTIME_LIB_PREFIX)
      ) {
        return;
      }

      return {
        path: args.path,
        namespace: THREE_MODULE_NAMESPACE,
      };
    });

    build.onResolve({ filter: /^\.\.?\//, namespace: THREE_MODULE_NAMESPACE }, (args) => ({
      path: resolveRelativePosixImport(resolveVirtualTsImporter(args.importer), args.path),
      namespace: THREE_MODULE_NAMESPACE,
    }));

    build.onLoad({ filter: /.*/, namespace: THREE_MODULE_NAMESPACE }, (args) => {
      if (
        args.path.startsWith(THREE_RUNTIME_PREFIX) ||
        args.path.startsWith(THREE_RUNTIME_LIB_PREFIX)
      ) {
        return {
          contents: threeRuntimeTsSources[args.path],
          loader: "ts",
        };
      }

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
