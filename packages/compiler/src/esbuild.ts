import { build } from "esbuild";

import type { CompileResult } from "@/index";
import { compile, getBundledJs, injectScriptIntoHtml } from "@/index";
import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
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

export const compileWithEsbuild = (
  source: unknown,
  options: PublicCompileOptions = {},
): Promise<CompileResult> => {
  return compile(source, {
    ...options,
    bundleJsToHtml: bundleJsToHtmlWithEsbuild,
  });
};
