import { readFile } from "node:fs/promises";
import type { PartialMessage, Plugin } from "esbuild";
import { ts } from "ts-morph";
import { compileSevenPlayTs } from "./index";

export type SevenPlayTsEsbuildPluginOptions = {
  filter?: RegExp;
};

export function sevenPlayTsEsbuildPlugin(options: SevenPlayTsEsbuildPluginOptions = {}): Plugin {
  const filter = options.filter ?? /\.playable\.sp$/;

  return {
    name: "seven-play-ts",
    setup(build) {
      build.onLoad({ filter }, async (args) => {
        const source = await readFile(args.path, "utf8");

        const result = compileSevenPlayTs(source, { fileName: args.path });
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
