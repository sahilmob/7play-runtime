import { Project, SourceFile, ts } from "ts-morph";
import { ComponentName, TopLevelDeclaration } from "./runtime-types";

export type EntityName = string;

export type PositionComponent = { x: number; y: number; z: number };
export type RotationComponent = { x: number; y: number; z: number };
export type ScaleComponent = { x: number; y: number; z: number };

export type Component = PositionComponent | RotationComponent | ScaleComponent;

export type ProgramAnalysis = {
  project: Project;
  runtimeTypes: SourceFile;
  diagnostics: ts.Diagnostic[];
  entitiesNames: Set<EntityName>;
  topLevelDeclarations: Set<TopLevelDeclaration>;
  componentsByEntityName: Map<EntityName, Map<ComponentName, Component>>;
};

export type CompileContext = {
  project: Project;
  fileName: string;
  sourceFile: SourceFile;
  analysis: ProgramAnalysis;
};
