import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compile, getBundledJs, injectScriptIntoHtml, prepareHtmlForBackend } from "@/index";

const COMPILER_PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
import type { Program } from "@7play/language";
import { BundleJsToHtml, BundleJsToHtmlInput, PublicCompileOptions } from "./types";

export const bundleJsToHtmlWithEsbuild: BundleJsToHtml = async ({
  backend,
  htmlTemplate,
  jsSource,
}: BundleJsToHtmlInput) => {
  const result = await build({
    stdin: {
      contents: jsSource,
      sourcefile: "entry.ts",
      loader: "ts",
      resolveDir: COMPILER_PACKAGE_DIR,
    },
    plugins: [],
    bundle: true,
    write: false,
    platform: "browser",
    format: "esm",
    minify: true,
    treeShaking: true,
  });

  const htmlWithRuntime = prepareHtmlForBackend(htmlTemplate, backend);

  return injectScriptIntoHtml(htmlWithRuntime, getBundledJs(result));
};

export const compileWithEsbuild = (program: Program, options: PublicCompileOptions = {}) => {
  return compile(program, {
    ...options,
    bundleJsToHtml: bundleJsToHtmlWithEsbuild,
  });
};
