import { ts, SourceFile } from "ts-morph";

export type DiagnosticCtx = {
  diagnostics: ts.Diagnostic[];
  sourceFile: SourceFile;
};

export type PushDiagnosticOptions = {
  category?: ts.DiagnosticCategory;
  code?: number;
};
