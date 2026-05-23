import type { PartialMessage, Plugin } from "esbuild";
import { build } from "esbuild";
import { createVirtualKaplayPlugin } from "@7play/kaplay-runtime/esbuild-plugin";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createBundleJsToHtml } from "@/bundle";
import { compile } from "@/index";
import { createNodeResolvedThreeJsPlugin } from "@/node-runtime-plugin";
import { compileSevenPlayTs, type SevenPlayTsCompileOptions } from "@7play/ts-frontend";
import { BundleJsToHtml, BundleJsToHtmlInput, PublicCompileOptions } from "./types";
import ts from "typescript";

const COMPILER_PACKAGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export type SevenPlayTsEsbuildPluginOptions = {
  backend?: SevenPlayTsCompileOptions["backend"];
  filter?: RegExp;
};

export function sevenPlayTsEsbuildPlugin(options: SevenPlayTsEsbuildPluginOptions = {}): Plugin {
  const backend = options.backend ?? "threejs";
  const filter = options.filter ?? /\.playable\.sp$/;

  return {
    name: "seven-play-ts",
    setup(build) {
      build.onLoad({ filter }, async (args) => {
        const { readFile } = await import("node:fs/promises");
        const source = await readFile(args.path, "utf8");

        const result = compileSevenPlayTs(source, { backend, fileName: args.path });
        const errors = result.diagnostics
          .filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error)
          .map((diagnostic) => toEsbuildMessage(diagnostic, args.path));
        const warnings = result.diagnostics
          .filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Warning)
          .map((diagnostic) => toEsbuildMessage(diagnostic, args.path));

        return {
          contents: result.code,
          loader: "ts",
          errors,
          warnings,
        };
      });
    },
  };
}

export const bundleJsToHtmlWithEsbuild: BundleJsToHtml = async ({
  backend,
  htmlTemplate,
  jsSource,
}: BundleJsToHtmlInput) =>
  createBundleJsToHtml(
    { build },
    {
      getRuntimePlugins(selectedBackend) {
        if (selectedBackend === "threejs") {
          return [createNodeResolvedThreeJsPlugin()];
        }

        return [createVirtualKaplayPlugin()];
      },
      resolveDir: COMPILER_PACKAGE_DIR,
    },
  )({
    backend,
    htmlTemplate,
    jsSource,
  });

export const compileWithEsbuild = (source: string, options: PublicCompileOptions = {}) => {
  return compile(source, {
    ...options,
    bundleJsToHtml: bundleJsToHtmlWithEsbuild,
  });
};

function toEsbuildMessage(diagnostic: ts.Diagnostic, defaultFile: string): PartialMessage {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
  const location =
    diagnostic.file && diagnostic.start !== undefined
      ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
      : null;

  return {
    text: message,
    location: location
      ? {
          file: diagnostic.file?.fileName ?? defaultFile,
          line: location.line + 1,
          column: location.character,
          length: diagnostic.length ?? 0,
          lineText: diagnostic.file?.text.split(/\r?\n/u)[location.line] ?? "",
          namespace: "file",
          suggestion: "",
        }
      : null,
  };
}
