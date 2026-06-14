import { Project, SourceFile, ts } from "ts-morph";
import { TopLevelDeclarations } from "./runtime-types";

export type EntityName = string;
export type ComponentName = string;

export type ProgramAnalysis = {
  diagnostics: ts.Diagnostic[];
  entitiesNames: Set<EntityName>;
  topLevelDeclarations: Set<TopLevelDeclarations>;
  componentByEntityName: Map<EntityName, Set<ComponentName>>;
};

export type CompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
};
