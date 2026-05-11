import { parseModule } from "meriyah";
import { expect } from "vitest";
import { EmptyFileSystem, type AstNode, type LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { clearDocuments, parseHelper } from "langium/test";
import type { Diagnostic } from "vscode-languageserver-types";
import type { CoreDocument, Program2D, Program3D } from "@7play/language";
import { createSevenPlayServices } from "@7play/language";

export type LanguageServices = ReturnType<typeof createSevenPlayServices>;
export type ParseCoreDocument = (input: string) => Promise<LangiumDocument<CoreDocument>>;
export type ParseProgram2D = (input: string) => Promise<LangiumDocument<Program2D>>;
export type ParseProgram3D = (input: string) => Promise<LangiumDocument<Program3D>>;

export async function createCoreLanguageTestServices(options?: { validation?: boolean }): Promise<{
  services: LanguageServices;
  parse: ParseCoreDocument;
}> {
  const services = createSevenPlayServices(EmptyFileSystem);
  const baseParse = parseHelper<CoreDocument>(services.SevenPlayCore);
  const parse: ParseCoreDocument = options?.validation
    ? (input) => baseParse(input, { validation: true })
    : (input) => baseParse(input);

  return { services, parse };
}

export async function createLanguageTestServices(options?: { validation?: boolean }): Promise<{
  services: LanguageServices;
  parse: ParseProgram2D;
}> {
  const services = createSevenPlayServices(EmptyFileSystem);
  const baseParse = parseHelper<Program2D>(services.SevenPlay2D);
  const parse: ParseProgram2D = options?.validation
    ? (input) => baseParse(input, { validation: true })
    : (input) => baseParse(input);

  return { services, parse };
}

export async function createThreeDLanguageTestServices(options?: {
  validation?: boolean;
}): Promise<{
  services: LanguageServices;
  parse: ParseProgram3D;
}> {
  const services = createSevenPlayServices(EmptyFileSystem);
  const baseParse = parseHelper<Program3D>(services.SevenPlay3D);
  const parse: ParseProgram3D = options?.validation
    ? (input) => baseParse(input, { validation: true })
    : (input) => baseParse(input);

  return { services, parse };
}

export async function clearLanguageDocuments(
  services: LanguageServices,
  document?: LangiumDocument<AstNode>,
): Promise<void> {
  if (document) {
    await clearDocuments(services.shared, [document]);
  }
}

export function checkProgramDocument<T extends AstNode>(
  document: LangiumDocument<T>,
): string | undefined {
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

export function formatDiagnostics<T extends AstNode>(document: LangiumDocument<T>): string {
  return document.diagnostics?.map(diagnosticToString).join("\n") ?? "";
}

export function namesOf<T extends { name?: string }>(nodes: readonly T[]): string {
  return nodes
    .map((node) => node.name)
    .filter((name): name is string => typeof name === "string")
    .join("\n  ");
}

function diagnosticToString(diagnostic: Diagnostic): string {
  return `[${diagnostic.range.start.line}:${diagnostic.range.start.character}..${diagnostic.range.end.line}:${diagnostic.range.end.character}]: ${diagnostic.message}`;
}

export function expectJsAstToEqual(actual: string, expected: string): void {
  expect(parseJsToComparableAst(actual)).toEqual(parseJsToComparableAst(expected));
}

function parseJsToComparableAst(source: string): unknown {
  return stripAstMetadata(
    parseModule(source, {
      next: true,
      module: true,
      loc: false,
      ranges: false,
      raw: false,
    }),
  );
}

function stripAstMetadata(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripAstMetadata);
  }

  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    const next: Record<string, unknown> = {};

    for (const [key, child] of Object.entries(object)) {
      if (
        key === "loc" ||
        key === "range" ||
        key === "start" ||
        key === "end" ||
        key === "raw" ||
        key === "source"
      ) {
        continue;
      }
      next[key] = stripAstMetadata(child);
    }

    return next;
  }

  return value;
}
