import { Project, ts } from "ts-morph";
import { analyzeProgram } from "@/analysis/program";
import { CompileContext } from "@/types/compile-ctx";

const FILE_NAME = "VIRTUAL_FILE.ts";

export const compile = (src: string) => {
  const diagnostics: ts.Diagnostic[] = [];
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    useInMemoryFileSystem: true,
  });

  const sourceFile = project.createSourceFile(FILE_NAME, src, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  const analysis = analyzeProgram(sourceFile.getStatements(), {
    diagnostics,
    sourceFile,
  });

  const _ = {
    project,
    analysis,
    sourceFile,
    fileName: FILE_NAME,
  } satisfies CompileContext;
};
