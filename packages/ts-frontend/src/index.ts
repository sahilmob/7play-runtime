import { createSevenPlayTsCompileContext } from "@/context";
import { collectSevenPlaySemanticDiagnosticsFromContext } from "@/semantic-validation";
import type { SevenPlayTsCompileOptions } from "@/types";
import { collectSevenPlayStructuralDiagnosticsFromContext } from "@/structural-validation";
import { ts } from "ts-morph";

export function compileSevenPlayTs(source: string, options: SevenPlayTsCompileOptions = {}) {
  const context = createSevenPlayTsCompileContext(source, options);
  const structuralDiagnostics = collectSevenPlayStructuralDiagnosticsFromContext(context);
  const semanticDiagnostics = collectSevenPlaySemanticDiagnosticsFromContext(context);
  const diagnostics = [...structuralDiagnostics, ...semanticDiagnostics];

  const hasErrors = diagnostics.some(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );

  return {
    diagnostics,
    code: hasErrors ? "" : source,
  };
}

export function createSevenPlayTsCompiler() {
  return {
    compile(source: string, options: SevenPlayTsCompileOptions) {
      return compileSevenPlayTs(source, options);
    },
  };
}

export {
  collectSevenPlaySemanticDiagnostics,
  collectSevenPlaySemanticDiagnosticsFromContext,
} from "./semantic-validation";
export {
  collectSevenPlayStructuralDiagnostics,
  collectSevenPlayStructuralDiagnosticsFromContext,
} from "./structural-validation";
export {
  createSevenPlayTsCompileContext,
  createSevenPlayTsProject,
  runtimeTypesPath,
} from "./context";

export type {
  SevenPlayTsCompileOptions,
  SevenPlayTsCompileResult,
  SevenPlayTsCompiler,
} from "./types";
