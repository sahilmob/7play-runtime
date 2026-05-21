import { createBundleJsToHtml, type BundleEsbuild } from "@/bundle";
import { compile, type CompileResult } from "@/index";
import { PublicCompileOptions } from "@/types";

export const createBrowserBundleJsToHtml = (esbuild: BundleEsbuild) =>
  createBundleJsToHtml(esbuild, { resolveDir: "/" });

export const createBrowserCompiler = (esbuild: BundleEsbuild) => {
  const bundleJsToHtml = createBrowserBundleJsToHtml(esbuild);

  return (source: string, options: PublicCompileOptions = {}): Promise<CompileResult> => {
    return compile(source, {
      ...options,
      bundleJsToHtml,
    });
  };
};
