import type {
  ArrowFunction,
  CallExpression,
  Expression,
  FunctionExpression,
  MethodDeclaration,
  Node,
  ObjectLiteralExpression,
  PropertyAssignment,
  VariableDeclaration,
} from "ts-morph";

import type { ProgramAnalysis, StateFieldCategory } from "@/analysis/program";
import type { NamedValue, SemanticEntity, SemanticProgram } from "@/semantic-model/program";
import type { ComponentKeys, EventKeys } from "@/runtime-types";

export type SemanticStateField = {
  name: string;
  category?: StateFieldCategory;
  property: PropertyAssignment;
  initializer: Expression;
};

export type SemanticComponentOption = {
  name: string;
  property: PropertyAssignment;
  initializer: Expression;
};

export type SemanticComponent = {
  kind: ComponentKeys;
  property: PropertyAssignment;
  initializer: ObjectLiteralExpression;
  options: Map<string, SemanticComponentOption>;
};

export type SystemFunction = MethodDeclaration | ArrowFunction | FunctionExpression;

export type SemanticSystem = {
  name: string;
  property: PropertyAssignment | MethodDeclaration;
  fn: SystemFunction;
};

export type SemanticEvent = {
  name: string;
  kind: EventKeys;
  property: PropertyAssignment;
  call: CallExpression;
  callback?: ArrowFunction | FunctionExpression;
  targetArgs: readonly Expression[];
};

export type SemanticStateMachine = {
  initial?: Expression;
  states?: Expression;
  context?: Expression;
  onEnter: Map<string, SemanticSystem>;
  onExit: Map<string, SemanticSystem>;
  onUpdate: Map<string, SemanticSystem>;
};

export type SemanticEntityModel = {
  entity: SemanticEntity;
  stateFields: Map<string, SemanticStateField>;
  components: Map<string, SemanticComponent>;
  systems: Map<string, SemanticSystem>;
  events: Map<string, SemanticEvent>;
  fsm?: SemanticStateMachine;
  children: Map<string, SemanticEntityModel>;
  collections: Map<string, SemanticCollectionModel>;
};

export type SemanticCollectionModel = {
  name: string;
  path: string;
  targetName?: string;
  from?: Expression;
  with?: ArrowFunction | FunctionExpression;
  item: SemanticEntityModel;
};

export type SemanticProgramModel = {
  sourceFile: SemanticProgram["sourceFile"];
  analysis: ProgramAnalysis;
  root: SemanticEntityModel;
  topLevelDeclarations: SemanticProgram["topLevelDeclarations"];
  prefabs: Map<string, SemanticEntityModel>;
  models: Map<string, NamedValue>;
  sounds: Map<string, NamedValue>;
  sprites: Map<string, NamedValue>;
  tutorials?: VariableDeclaration;
  config?: ObjectLiteralExpression;
};

export type RecognizedSectionNode =
  | PropertyAssignment
  | MethodDeclaration
  | CallExpression
  | ObjectLiteralExpression
  | Expression
  | Node;
