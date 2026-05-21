import path from "node:path";
import { fileURLToPath } from "node:url";
import { Project, SourceFile, ts } from "ts-morph";

import { analyzeProgram, type ProgramAnalysis } from "@/analysis/program";
import { SOURCEFILE } from "@/lib/constants";
import type { SevenPlayTsCompileOptions } from "@/types";

const packageDir = path.dirname(fileURLToPath(import.meta.url));
export const runtimeTypesPath = path.resolve(packageDir, "runtime-types.ts");

export type SevenPlayTsCompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
};

export const createSevenPlayTsProject = () =>
  new Project({
    skipAddingFilesFromTsConfig: true,
    compilerOptions: {
      baseUrl: packageDir,
      paths: {
        "@/*": ["src/*"],
      },
    },
  });

export const createSevenPlayTsCompileContext = (
  source: string,
  options: SevenPlayTsCompileOptions = {},
): SevenPlayTsCompileContext => {
  const project = createSevenPlayTsProject();
  const fileName = options.fileName ?? SOURCEFILE;
  const sourceFile = project.createSourceFile(fileName, source, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  project.addSourceFileAtPathIfExists(runtimeTypesPath);

  return {
    project,
    fileName,
    sourceFile,
    analysis: analyzeProgram(sourceFile.getStatements()),
  };
};
