import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { CompileContext, ProgramAnalysis } from "@/types/compile-ctx";
import { RUNTIME_TYPES_FILE_NAME, ENTRY_FILE_NAME } from "./lib/constants";

export const compile = (src: string) => {
  const diagnostics: ts.Diagnostic[] = [];
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    useInMemoryFileSystem: true,
  });

  const runtimeTypes = project.createSourceFile(RUNTIME_TYPES_FILE_NAME, rawRuntimeTypes, {
    overwrite: true,
  });

  const sourceFile = project.createSourceFile(ENTRY_FILE_NAME, src, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  project.resolveSourceFileDependencies();

  const analysis = {
    project,
    runtimeTypes,
    diagnostics,
    entitiesNames: new Set(),
    topLevelDeclarations: new Set(),
    componentsByEntityName: new Map(),
  } satisfies ProgramAnalysis;

  analyzeProgram(sourceFile.getStatements(), analysis);
  analysis.diagnostics.push(
    ...sourceFile.getPreEmitDiagnostics().map((diagnostic) => diagnostic.compilerObject),
  );

  return {
    project,
    analysis,
    sourceFile,
    fileName: ENTRY_FILE_NAME,
  } satisfies CompileContext;
};
