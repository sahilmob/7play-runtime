import { EmptyFileSystem, type LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { clearDocuments, parseHelper } from "langium/test";
import type { Diagnostic } from "vscode-languageserver-types";
import type { Program } from "@7play/language";
import { createSevenPlayServices } from "@7play/language";

export type LanguageServices = ReturnType<typeof createSevenPlayServices>;
export type ParseProgram = (input: string) => Promise<LangiumDocument<Program>>;

export async function createLanguageTestServices(options?: { validation?: boolean }): Promise<{
  services: LanguageServices;
  parse: ParseProgram;
}> {
  const services = createSevenPlayServices(EmptyFileSystem);
  const baseParse = parseHelper<Program>(services.SevenPlay);
  const parse: ParseProgram = options?.validation
    ? (input) => baseParse(input, { validation: true })
    : (input) => baseParse(input);

  return { services, parse };
}

export async function clearLanguageDocuments(
  services: LanguageServices,
  document?: LangiumDocument<Program>,
): Promise<void> {
  if (document) {
    await clearDocuments(services.shared, [document]);
  }
}

export function checkProgramDocument(document: LangiumDocument<Program>): string | undefined {
  return (
    (document.parseResult.parserErrors.length &&
      s`
        Parser errors:
          ${document.parseResult.parserErrors.map((error) => error.message).join("\n  ")}
    `) ||
    (document.parseResult.value === undefined && `ParseResult is 'undefined'.`) ||
    undefined
  );
}

export function formatDiagnostics(document: LangiumDocument<Program>): string {
  return document.diagnostics?.map(diagnosticToString).join("\n") ?? "";
}

export function namesOf<T extends { name: string }>(nodes: readonly T[]): string {
  return nodes.map((node) => node.name).join("\n  ");
}

function diagnosticToString(diagnostic: Diagnostic): string {
  return `[${diagnostic.range.start.line}:${diagnostic.range.start.character}..${diagnostic.range.end.line}:${diagnostic.range.end.character}]: ${diagnostic.message}`;
}

export function normalizeBlankLines(value: string): string {
  return value.replace(/\n{3,}/g, "\n\n").trim();
}
