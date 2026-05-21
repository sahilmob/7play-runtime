import { type SevenPlayTsCompileContext, createSevenPlayTsCompileContext } from "@/context";
import type { SevenPlayTsCompileOptions } from "@/types";
import { validateProgramDeclarations } from "@/validation/program";
import { ts } from "ts-morph";

export const collectSevenPlaySemanticDiagnosticsFromContext = (
  context: SevenPlayTsCompileContext,
): ts.Diagnostic[] => {
  const diagnostics: ts.Diagnostic[] = [];

  validateProgramDeclarations(context.sourceFile.getStatements(), {
    sourceFile: context.sourceFile,
    diagnostics,
    analysis: context.analysis,
  });

  return diagnostics;
};

export const collectSevenPlaySemanticDiagnostics = (
  source: string,
  options: SevenPlayTsCompileOptions = {},
): ts.Diagnostic[] =>
  collectSevenPlaySemanticDiagnosticsFromContext(createSevenPlayTsCompileContext(source, options));
