import type { Tween } from "@tweenjs/tween.js";
import { Project, SourceFile, ts } from "ts-morph";
import { ComponentName, TopLevelDeclaration } from "./runtime-types";

export type EntityName = string;
export type AnimationTweenState = Record<string, number>;

export type RuntimeAnimation = {
  // type: AnimatableRequestType;
  from: AnimationTweenState;
  to: AnimationTweenState;
  tween: Tween<AnimationTweenState>;
};

export type SceneComponent = {};
export type CarrierComponent = {};
export type AcquiredComponent = {};
export type DespawnedComponent = {};
export type DropTargetComponent = {};
export type PositionComponent = { x: number; y: number; z: number };
export type RotationComponent = { x: number; y: number; z: number };
export type ScaleComponent = { x: number; y: number; z: number };
export type BoxColliderComponent = {
  width: number;
  height: number;
  depth: number;
};
export type CapsuleColliderComponent = {
  radius: number;
  length: number;
};
export type CylinderColliderComponent = {
  radius: number;
  height: number;
};
export type SphereColliderComponent = {
  radius: number;
};
export type DraggableComponent = {
  x: number;
  y: number;
  z: number;
};

export type SpawnOrderComponent = {
  value: number;
};

export type PathComponent = {
  divisions: number;
  segments: [number, number, number][];
};

export type AnimationComponent = {
  animations: RuntimeAnimation[];
};

export type AudioComponent = {
  src: string;
  loop?: boolean;
  volume?: number;
};

export type PositionalAudioComponent = {
  src: string;
  loop?: boolean;
  volume?: number;
  refDistance: number;
};

export type Component =
  | SceneComponent
  | CarrierComponent
  | AcquiredComponent
  | DespawnedComponent
  | DropTargetComponent
  | PositionComponent
  | RotationComponent
  | ScaleComponent
  | BoxColliderComponent
  | CapsuleColliderComponent
  | CylinderColliderComponent
  | SphereColliderComponent
  | DraggableComponent
  | SpawnOrderComponent
  | PathComponent
  | AnimationComponent
  | AudioComponent
  | PositionalAudioComponent;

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
