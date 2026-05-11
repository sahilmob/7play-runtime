import { EmptyFileSystem, URI, type LangiumDocument } from "langium";
import type { DefaultSharedModuleContext } from "langium/lsp";
import type { Diagnostic } from "vscode-languageserver-types";
import type { Program } from "./generated/ast";
import {
  createSevenPlayServices,
  type SevenPlayCoreServices,
  type SevenPlay2DServices,
  type SevenPlay3DServices,
} from "./seven-play-module";

let nextDocumentId = 1;

export type ParseProgramOptions = {
  documentUri?: string;
  validation?: boolean;
};

export type SevenPlayParser = {
  services: {
    SevenPlayCore: SevenPlayCoreServices;
    SevenPlay2D: SevenPlay2DServices;
    SevenPlay3D: SevenPlay3DServices;
  };
  parseProgram: (input: string, options?: ParseProgramOptions) => Promise<LangiumDocument<Program>>;
};

export function createSevenPlayParser(
  context: DefaultSharedModuleContext = EmptyFileSystem,
): SevenPlayParser {
  const services = createSevenPlayServices(context);
  const defaultExtension = services.SevenPlay2D.LanguageMetaData.fileExtensions[0] ?? ".sp2";

  return {
    services,
    async parseProgram(input, options) {
      const uri = URI.parse(
        options?.documentUri ?? `memory:///program-${nextDocumentId++}${defaultExtension}`,
      );
      services.shared.workspace.LangiumDocuments.deleteDocument(uri);

      const document = services.shared.workspace.LangiumDocumentFactory.fromString<Program>(
        input,
        uri,
      );
      services.shared.workspace.LangiumDocuments.addDocument(document);
      await services.shared.workspace.DocumentBuilder.build([document], {
        validation: options?.validation ?? true,
      });

      return document;
    },
  };
}

export function getDocumentErrorDiagnostics(document: LangiumDocument<Program>): Diagnostic[] {
  return (document.diagnostics ?? []).filter((diagnostic) => diagnostic.severity === 1);
}

export function formatDocumentDiagnostics(document: LangiumDocument<Program>): string {
  return (document.diagnostics ?? []).map(diagnosticToString).join("\n");
}

function diagnosticToString(diagnostic: Diagnostic): string {
  return `[${diagnostic.range.start.line + 1}:${diagnostic.range.start.character + 1}..${diagnostic.range.end.line + 1}:${diagnostic.range.end.character + 1}]: ${diagnostic.message}`;
}
