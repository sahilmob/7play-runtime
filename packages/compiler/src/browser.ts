import type { BuildResult, Plugin } from "esbuild";

import {
  compile,
  getBundledJs,
  injectScriptIntoHtml,
  prepareHtmlForBackend,
  type CompileResult,
} from "@/index";
import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
import { createVirtualThreeJsPlugin } from "@7play/three-runtime/esbuild-plugin";
import { createVirtualPlayCanvasPlugin } from "@/playcanvas-esbuild-plugin";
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
  return async ({ backend, htmlTemplate, jsSource }: BundleJsToHtmlInput) => {
    const result = await esbuild.build({
      stdin: {
        contents: jsSource,
        sourcefile: "entry.ts",
        loader: "ts",
        resolveDir: "/",
      },
      plugins: [
        createVirtualKaplayPlugin(),
        createVirtualPlayCanvasPlugin(),
        createVirtualThreeJsPlugin(),
      ],
      bundle: true,
      write: false,
      platform: "browser",
      format: "esm",
      minify: true,
      treeShaking: true,
    });

    const htmlWithRuntime =
      backend === "playcanvas" ? prepareHtmlForBackend(htmlTemplate, backend) : htmlTemplate;

    return injectScriptIntoHtml(htmlWithRuntime, getBundledJs(result));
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
