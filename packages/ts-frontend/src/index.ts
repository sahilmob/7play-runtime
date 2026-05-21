import { ts } from "ts-morph";

import { LoweredProgramModel } from "@/lowered-model";
import type { SevenPlayTsCompileOptions } from "@/types";
import { createSevenPlayTsCompileContext } from "@/context";
import { generateThreeJsProgram } from "@/generation/threejs";
import { collectSevenPlaySemanticDiagnosticsFromContext } from "@/validation/semantic";
import { collectSevenPlayStructuralDiagnosticsFromContext } from "@/validation/structural";

function buildOutputCode(
  source: string,
  options: SevenPlayTsCompileOptions,
  loweredModel: LoweredProgramModel | undefined,
): string {
  if (options.backend === "threejs" && loweredModel) {
    return generateThreeJsProgram(loweredModel);
  }

  return source;
}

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
    code: hasErrors ? "" : buildOutputCode(source, options, context.loweredModel),
    semanticProgram: context.semanticProgram,
    semanticModel: context.semanticModel,
    loweredModel: context.loweredModel,
  };
}

export type {
  SevenPlayTsCompileOptions,
  SevenPlayTsCompileResult,
  SevenPlayTsCompiler,
} from "./types";
export {
  RUNTIME_TYPES_SOURCE_TEXT,
  RUNTIME_TYPES_VIRTUAL_FILE_NAME,
  RUNTIME_TYPES_VIRTUAL_MODULE_SPECIFIER,
} from "./generated/runtime-types-source.generated";
export { collectSevenPlaySemanticDiagnostics } from "./validation/semantic";
export { collectSevenPlayStructuralDiagnostics } from "./validation/structural";
