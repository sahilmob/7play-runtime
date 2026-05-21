import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Project, SourceFile, ts } from "ts-morph";

import { buildLoweredProgramModel, type LoweredProgramModel } from "@/lowered-model";
import { analyzeProgram, type ProgramAnalysis } from "@/analysis/program";
import { SOURCEFILE } from "@/lib/constants";
import { buildSemanticProgramModel, type SemanticProgramModel } from "@/semantic-model";
import { buildSemanticProgram, type SemanticProgram } from "@/semantic-model/program";
import type { SevenPlayTsCompileOptions } from "@/types";

export type SevenPlayTsCompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
  semanticProgram?: SemanticProgram;
  semanticModel?: SemanticProgramModel;
  loweredModel?: LoweredProgramModel;
};

const packageDir = path.dirname(fileURLToPath(import.meta.url));
export const runtimeTypesPath = resolveRuntimeTypesPath(packageDir);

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

  const analysis = analyzeProgram(sourceFile.getStatements());
  const semanticProgram = buildSemanticProgram(sourceFile, analysis);
  const semanticModel = semanticProgram ? buildSemanticProgramModel(semanticProgram) : undefined;

  return {
    project,
    fileName,
    sourceFile,
    analysis,
    semanticProgram,
    semanticModel,
    loweredModel: semanticModel ? buildLoweredProgramModel(semanticModel) : undefined,
  };
};

function resolveRuntimeTypesPath(baseDir: string): string {
  const candidates = [
    path.resolve(baseDir, "runtime-types.ts"),
    path.resolve(baseDir, "runtime-types.d.mts"),
    path.resolve(baseDir, "runtime-types.mjs"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return candidates[0];
}
