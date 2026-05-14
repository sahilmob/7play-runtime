import type { Plugin } from "esbuild";

import { browserRuntimeModuleSources } from "../generated/browser-runtime-sources";
import {
  BITECS_MODULE_ID,
  BITECS_ROOT_MODULE,
  THREE_ADDITIONS_PREFIX,
  THREE_MODULE_NAMESPACE,
  THREE_ROOT_MODULE,
} from "./three-module";

const splitPosixPath = (value: string): string[] => value.split("/").filter(Boolean);

const dirnamePosix = (value: string): string => {
  const parts = splitPosixPath(value);
  parts.pop();
  return parts.join("/");
};

const normalizePosix = (value: string): string => {
  const normalizedParts: string[] = [];

  for (const part of value.split("/")) {
    if (part === "" || part === ".") {
      continue;
    }

    if (part === "..") {
      normalizedParts.pop();
      continue;
    }

    normalizedParts.push(part);
  }

  return normalizedParts.join("/");
};

const resolveRelativePosixImport = (importer: string, specifier: string): string =>
  normalizePosix(`${dirnamePosix(importer)}/${specifier}`);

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
      const contents = browserRuntimeModuleSources[args.path];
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
