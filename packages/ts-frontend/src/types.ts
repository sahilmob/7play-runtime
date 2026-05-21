import type { LoweredProgramModel } from "@/lowered-model";
import type ts from "typescript";
import type { SemanticProgramModel } from "@/semantic-model";
import type { SemanticProgram } from "@/semantic-model/program";

export type SevenPlayTsCompileResult = {
  code: string;
  diagnostics: ts.Diagnostic[];
  map?: string;
  semanticProgram?: SemanticProgram;
  semanticModel?: SemanticProgramModel;
  loweredModel?: LoweredProgramModel;
};

export type SevenPlayTsCompileBackend = "source" | "threejs";

export type SevenPlayTsCompileOptions = {
  backend?: SevenPlayTsCompileBackend;
  fileName?: string;
  sourceFile?: ts.SourceFile;
};

export type SevenPlayTsCompiler = {
  compile(source: string, options?: SevenPlayTsCompileOptions): SevenPlayTsCompileResult;
};
