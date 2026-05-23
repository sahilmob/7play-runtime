import type { Plugin } from "esbuild";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const compilerPackageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const threeRuntimeRoot = path.resolve(compilerPackageDir, "../three-runtime/src/runtime");

const THREE_RUNTIME_PREFIX = "@7play/three-runtime/runtime";

export function createNodeResolvedThreeJsPlugin(): Plugin {
  return {
    name: "node-resolved-three-runtime",
    setup(build) {
      build.onResolve({ filter: /^@7play\/three-runtime\/runtime(?:\/.+)?$/ }, (args) => {
        if (!args.path.startsWith(THREE_RUNTIME_PREFIX)) {
          return;
        }

        const subpath = args.path.slice(THREE_RUNTIME_PREFIX.length).replace(/^\/+/u, "");
        const resolvedPath = resolveRuntimeSourceFile(threeRuntimeRoot, subpath);
        return { path: resolvedPath };
      });
    },
  };
}

function resolveRuntimeSourceFile(runtimeRoot: string, subpath: string): string {
  const candidates = [
    path.join(runtimeRoot, `${subpath}.ts`),
    path.join(runtimeRoot, subpath, "index.ts"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(`Could not resolve runtime source for ${THREE_RUNTIME_PREFIX}/${subpath}`);
}
