import type { Plugin } from "esbuild";

import type {
  BuildResult,
  BundleJsToHtml,
  BundleJsToHtmlInput,
} from "./compiler";
import { getBundledJs, injectScriptIntoHtml } from "./compiler";
import { createVirtualKaplayPlugin } from "./virtual-kaplay-plugin";

type BrowserEsbuild = {
  build(options: {
    bundle: boolean;
    format: "esm";
    minify: boolean;
    platform: "browser";
    plugins: Plugin[];
    treeShaking: boolean;
    write: false;
    stdin: {
      contents: string;
      loader: "ts";
      resolveDir: string;
      sourcefile: string;
    };
  }): Promise<BuildResult>;
};

export const createBrowserBundleJsToHtml = (
  esbuild: BrowserEsbuild,
): BundleJsToHtml => {
  return async ({ htmlTemplate, jsSource }: BundleJsToHtmlInput) => {
    const result = await esbuild.build({
      stdin: {
        contents: jsSource,
        sourcefile: "entry.ts",
        loader: "ts",
        resolveDir: "/",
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
};
