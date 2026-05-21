import {
  type SevenPlayTsCompileContext,
  createSevenPlayTsCompileContext,
  runtimeTypesPath,
} from "@/context";
import { collectNativeDeclarativeDiagnostics } from "@/native-validation";
import type { SevenPlayTsCompileOptions } from "@/types";
import { ts } from "ts-morph";

export const collectSevenPlayStructuralDiagnosticsFromContext = (
  context: SevenPlayTsCompileContext,
): ts.Diagnostic[] => {
  const sourceDiagnostics = context.project
    .getPreEmitDiagnostics()
    .map((diagnostic) => diagnostic.compilerObject)
    .filter((diagnostic) => diagnostic.file?.fileName === context.sourceFile.getFilePath());
  const nativeDeclarativeDiagnostics = collectNativeDeclarativeDiagnostics(
    context.project,
    context.sourceFile,
    runtimeTypesPath,
  );

  return [...sourceDiagnostics, ...nativeDeclarativeDiagnostics];
};

export const collectSevenPlayStructuralDiagnostics = (
  source: string,
  options: SevenPlayTsCompileOptions = {},
): ts.Diagnostic[] =>
  collectSevenPlayStructuralDiagnosticsFromContext(
    createSevenPlayTsCompileContext(source, options),
  );
