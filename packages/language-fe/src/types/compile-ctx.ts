import { Project, SourceFile } from "ts-morph";
import { TopLevelDeclarations } from "./runtime-types";

export type EntityName = string;
export type ComponentName = string;

export type ProgramAnalysis = {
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
