import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { CompileContext, ProgramAnalysis } from "@/types/compile-ctx";

const FILE_NAME = "VIRTUAL_FILE.ts";

export const compile = (src: string) => {
  // eslint-disable-next-line no-unused-vars
  const diagnostics: ts.Diagnostic[] = [];
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    useInMemoryFileSystem: true,
  });

  const runtimeTypes = project.createSourceFile("types.ts", rawRuntimeTypes, {
    overwrite: true,
  });

  const sourceFile = project.createSourceFile(FILE_NAME, src, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  const analysis = {
    project,
    runtimeTypes,
    diagnostics: [],
    entitiesNames: new Set(),
    topLevelDeclarations: new Set(),
    componentByEntityName: new Map(),
  } satisfies ProgramAnalysis;

  analyzeProgram(sourceFile.getStatements(), analysis);

  const _ = {
    project,
    analysis,
    sourceFile,
    fileName: FILE_NAME,
  } satisfies CompileContext;
};
