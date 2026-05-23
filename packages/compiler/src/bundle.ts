import type { BuildResult, Plugin } from "esbuild";
import { getBundledJs, injectScriptIntoHtml } from "@/index";
import type { BundleJsToHtml, BundleJsToHtmlInput } from "@/types";

export type BundleEsbuild = {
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

export function createBundleJsToHtml(
  esbuild: BundleEsbuild,
  options: {
    getRuntimePlugins(backend: BundleJsToHtmlInput["backend"]): Plugin[];
    resolveDir: string;
  },
): BundleJsToHtml {
  return async ({ backend, htmlTemplate, jsSource }: BundleJsToHtmlInput) => {
    const result = await esbuild.build({
      stdin: {
        contents: jsSource,
        sourcefile: "entry.ts",
        loader: "ts",
        resolveDir: options.resolveDir,
      },
      plugins: options.getRuntimePlugins(backend),
      bundle: true,
      write: false,
      platform: "browser",
      format: "esm",
      minify: true,
      treeShaking: true,
    });

    return injectScriptIntoHtml(htmlTemplate, getBundledJs(result));
  };
}
