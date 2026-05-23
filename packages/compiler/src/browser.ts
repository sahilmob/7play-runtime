import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
import { createVirtualThreeJsPlugin } from "@7play/three-runtime/esbuild-plugin";
import { createBundleJsToHtml, type BundleEsbuild } from "@/bundle";
import { compile, type CompileResult } from "@/index";
import { PublicCompileOptions } from "@/types";

export const createBrowserBundleJsToHtml = (esbuild: BundleEsbuild) =>
  createBundleJsToHtml(esbuild, {
    getRuntimePlugins(backend) {
      if (backend === "threejs") {
        return [createVirtualThreeJsPlugin()];
      }

      return [createVirtualKaplayPlugin()];
    },
    resolveDir: "/",
  });

export const createBrowserCompiler = (esbuild: BundleEsbuild) => {
  const bundleJsToHtml = createBrowserBundleJsToHtml(esbuild);

  return (source: string, options: PublicCompileOptions = {}): Promise<CompileResult> => {
    return compile(source, {
      ...options,
      bundleJsToHtml,
    });
  };
};
