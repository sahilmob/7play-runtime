import { ProgramAnalysis } from "@/analysis/program";
import { SourceFile, ts } from "ts-morph";

export type ValidationCtx = {
  diagnostics: ts.Diagnostic[];
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
};

export const getEntityBindingName = (entityPath: string): string =>
  entityPath.split(".").at(-1) ?? entityPath;
