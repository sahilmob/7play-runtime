import { Project, SourceFile, ts } from "ts-morph";

import { buildLoweredProgramModel, type LoweredProgramModel } from "@/lowered-model";
import { analyzeProgram, type ProgramAnalysis } from "@/analysis/program";
import { SOURCEFILE } from "@/lib/constants";
import {
  RUNTIME_TYPES_SOURCE_TEXT,
  RUNTIME_TYPES_VIRTUAL_FILE_NAME,
  RUNTIME_TYPES_VIRTUAL_MODULE_SPECIFIER,
} from "@/generated/runtime-types-source.generated";
import { buildSemanticProgramModel, type SemanticProgramModel } from "@/semantic-model";
import { buildSemanticProgram, type SemanticProgram } from "@/semantic-model/program";
import type { SevenPlayTsCompileOptions } from "@/types";

export type SevenPlayTsCompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
  runtimeTypesFilePath: string;
  runtimeTypesModuleSpecifier: string;
  semanticProgram?: SemanticProgram;
  semanticModel?: SemanticProgramModel;
  loweredModel?: LoweredProgramModel;
};

export const createSevenPlayTsProject = () =>
  new Project({
    skipAddingFilesFromTsConfig: true,
    useInMemoryFileSystem: true,
  });

export const createSevenPlayTsCompileContext = (
  source: string,
  options: SevenPlayTsCompileOptions = {},
): SevenPlayTsCompileContext => {
  const project = createSevenPlayTsProject();
  const fileName = normalizeCompileFilePath(options.fileName ?? SOURCEFILE);
  const sourceFile = project.createSourceFile(fileName, source, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });
  const runtimeTypesFilePath = resolveSiblingVirtualFilePath(
    sourceFile.getFilePath(),
    RUNTIME_TYPES_VIRTUAL_FILE_NAME,
  );

  project.createSourceFile(runtimeTypesFilePath, RUNTIME_TYPES_SOURCE_TEXT, {
    scriptKind: ts.ScriptKind.TS,
    overwrite: true,
  });

  const analysis = analyzeProgram(sourceFile.getStatements());
  const semanticProgram = buildSemanticProgram(sourceFile, analysis);
  const semanticModel = semanticProgram ? buildSemanticProgramModel(semanticProgram) : undefined;

  return {
    project,
    fileName,
    sourceFile,
    analysis,
    runtimeTypesFilePath,
    runtimeTypesModuleSpecifier: RUNTIME_TYPES_VIRTUAL_MODULE_SPECIFIER,
    semanticProgram,
    semanticModel,
    loweredModel: semanticModel ? buildLoweredProgramModel(semanticModel) : undefined,
  };
};

function resolveSiblingVirtualFilePath(filePath: string, siblingFileName: string): string {
  const unixIndex = filePath.lastIndexOf("/");
  const windowsIndex = filePath.lastIndexOf("\\");
  const separatorIndex = Math.max(unixIndex, windowsIndex);

  if (separatorIndex === -1) {
    return siblingFileName;
  }

  return `${filePath.slice(0, separatorIndex + 1)}${siblingFileName}`;
}

function normalizeCompileFilePath(fileName: string): string {
  const trimmed = fileName.trim();
  const schemeMatch = /^([a-zA-Z][a-zA-Z\d+\-.]*):\/\/(.*)$/u.exec(trimmed);

  if (!schemeMatch) {
    return trimmed;
  }

  const [, , rest] = schemeMatch;
  const normalizedRest = rest.replace(/\\/gu, "/").replace(/^\/+/u, "");

  return `/${normalizedRest}`;
}
