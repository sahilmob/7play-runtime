import { build } from "esbuild";

import { compile, getBundledJs, injectScriptIntoHtml } from "@/index";
import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
import type { Program } from "@7play/language";
import { BundleJsToHtml, BundleJsToHtmlInput, PublicCompileOptions } from "./types";

export const bundleJsToHtmlWithEsbuild: BundleJsToHtml = async ({
  htmlTemplate,
  jsSource,
}: BundleJsToHtmlInput) => {
  const result = await build({
    stdin: {
      contents: jsSource,
      sourcefile: "entry.ts",
      loader: "ts",
      resolveDir: ".",
    },
    plugins: [createVirtualKaplayPlugin()],
    bundle: true,
    write: false,
    platform: "browser",
    format: "esm",
    minify: true,
    treeShaking: true,
  });

  return injectScriptIntoHtml(htmlTemplate, getBundledJs(result));
};

export const compileWithEsbuild = (program: Program, options: PublicCompileOptions = {}) => {
  return compile(program, {
    ...options,
    bundleJsToHtml: bundleJsToHtmlWithEsbuild,
  });
};
