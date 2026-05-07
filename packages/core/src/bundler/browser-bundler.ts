import type { Plugin } from "esbuild";

import type {
  BuildResult,
  BundleJsToHtml,
  CompileResult,
  BundleJsToHtmlInput,
  PublicCompileOptions,
} from "../compiler";
import { createVirtualKaplayPlugin } from "../kaplay/virtual-kaplay-plugin";
import { compile, getBundledJs, injectScriptIntoHtml } from "../compiler";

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

export const createBrowserCompiler = (esbuild: BrowserEsbuild) => {
  const bundleJsToHtml = createBrowserBundleJsToHtml(esbuild);

  return (
    source: unknown,
    options: PublicCompileOptions = {},
  ): Promise<CompileResult> => {
    return compile(source, {
      ...options,
      bundleJsToHtml,
    });
  };
};
