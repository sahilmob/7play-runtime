import { SourceFile } from "ts-morph";
import type ts from "typescript";

export type SevenPlayTsCompileResult = {
  code: string;
  diagnostics: ts.Diagnostic[];
  map?: string;
};

export type SevenPlayTsCompileOptions = {
  fileName?: string;
  sourceFile?: ts.SourceFile;
};

export type SevenPlayTsCompiler = {
  compile(source: string, options?: SevenPlayTsCompileOptions): SevenPlayTsCompileResult;
};

export type ValidationCtx = {
  diagnostics: ts.Diagnostic[];
  sourceFile: SourceFile;
  runtimeTypes: SourceFile;
};
