import { Project, SourceFile, ts } from "ts-morph";
import { TopLevelDeclaration } from "./runtime-types";

export type EntityName = string;
export type ComponentName = string;

export type ProgramAnalysis = {
  project: Project;
  runtimeTypes: SourceFile;
  diagnostics: ts.Diagnostic[];
  entitiesNames: Set<EntityName>;
  topLevelDeclarations: Set<TopLevelDeclaration>;
  componentByEntityName: Map<EntityName, Set<ComponentName>>;
};

export type CompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
};
