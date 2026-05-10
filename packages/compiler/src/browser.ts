import type { BuildResult, Plugin } from "esbuild";

import { compile, getBundledJs, injectScriptIntoHtml, type CompileResult } from "@/index";
import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
import type { Program } from "@7play/language";
import { BundleJsToHtml, BundleJsToHtmlInput, PublicCompileOptions } from "@/types";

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

export const createBrowserBundleJsToHtml = (esbuild: BrowserEsbuild): BundleJsToHtml => {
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

  return (program: Program, options: PublicCompileOptions = {}): Promise<CompileResult> => {
    return compile(program, {
      ...options,
      bundleJsToHtml,
    });
  };
};
