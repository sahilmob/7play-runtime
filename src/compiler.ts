import T from "typebox";
import path from "node:path";
import { build } from "vite";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import TBSchema, { ParseError } from "typebox/schema";
import type { OutputAsset, RolldownOutput, RolldownWatcher } from "rolldown";
import { viteSingleFile } from "vite-plugin-singlefile";

import { Schema } from "./schema";

type CompiledInput = T.Static<typeof Schema>;
type RootConfig = CompiledInput["root"];

const compilerDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(compilerDir, "..");
const bundleRoot = path.resolve(projectRoot, "src/bundle");
const bundleEntry = path.resolve(bundleRoot, "index.ts");

const Right = T.Object({
  html: T.String(),
});
const Left = T.Unsafe<ParseError>(T.Object({}));
const CompiledSchema = TBSchema.Compile(Schema);

export const compile = async (
  source: unknown,
): Promise<T.Static<typeof Right> | T.Static<typeof Left>> => {
  try {
    const result = CompiledSchema.Parse(source);
    const root = buildRoot(result.root);
    await writeFile(bundleEntry, root, "utf8");

    const bundle = await build({
      configFile: false,
      root: bundleRoot,
      base: "./",
      plugins: [
        viteSingleFile({
          removeViteModuleLoader: true,
        }),
      ],
      build: {
        write: false,
        minify: "oxc",
        assetsInlineLimit: () => true,
        cssCodeSplit: false,
        rollupOptions: {
          input: path.resolve(bundleRoot, "index.html"),
        },
      },
    });

    return { html: getHtml(asBuildOutput(bundle)) };
  } catch (e) {
    if (e instanceof ParseError) {
      return e;
    }

    throw e;
  }
};

const buildRoot = (root: RootConfig) => {
  const rootConfig = Object.keys(root).length > 0 ? JSON.stringify(root) : "";

  return `
import kaplay from "kaplay";

const k = kaplay(${rootConfig});
`;
};

const getHtml = (bundle: RolldownOutput | RolldownOutput[]) => {
  const outputs = Array.isArray(bundle) ? bundle : [bundle];

  for (const output of outputs) {
    for (const asset of output.output) {
      if (
        isOutputAsset(asset) &&
        asset.fileName === "index.html" &&
        typeof asset.source === "string"
      ) {
        return asset.source;
      }
    }
  }

  throw new Error("Failed to find bundled index.html output");
};

const asBuildOutput = (
  bundle: Awaited<ReturnType<typeof build>>,
): RolldownOutput | RolldownOutput[] => {
  if (isWatcher(bundle)) {
    throw new Error("Expected build output but received a watcher");
  }

  return bundle;
};

const isWatcher = (value: unknown): value is RolldownWatcher => {
  return (
    typeof value === "object" &&
    value !== null &&
    "close" in value &&
    "on" in value
  );
};

const isOutputAsset = (
  value: OutputAsset | { type: string },
): value is OutputAsset => {
  return value.type === "asset";
};
