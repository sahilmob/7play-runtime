import { build } from "esbuild";

import { getBundledJs, injectScriptIntoHtml } from "./compiler";
import { createVirtualKaplayPlugin } from "./virtual-kaplay-plugin";
import type { BundleJsToHtml, BundleJsToHtmlInput } from "./compiler";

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
