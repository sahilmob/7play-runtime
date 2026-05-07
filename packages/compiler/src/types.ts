import T from "typebox";

import { Schema } from "@7play/types/schema";
import type {
  BooleanExprInput,
  BindingRefInput,
  CallArgInput,
  ScalarExprInput,
  StringExprInput,
  Vec2ExprInput,
} from "@7play/types/schema/types";
import { System as SystemSchema } from "@7play/types/schema/systems";

export type CompiledInput = T.Static<typeof Schema>;
export type GameOptions = CompiledInput["gameOptions"];
export type RootEntity = CompiledInput["root"];
export type Components = RootEntity["components"];
export type Component = NonNullable<Components>[number];
export type System = T.Static<typeof SystemSchema>;
export type Systems = readonly System[] | undefined;
export type Sprites = CompiledInput["sprites"];
export type Sounds = CompiledInput["sounds"];
export type BitmapFonts = CompiledInput["bitmapFonts"];
export type Events = RootEntity["events"];
export type Callbacks = readonly System[];
export type SystemArg = Extract<System, { type: "debug-log" }>["args"][number];
export type Bindings = Map<string, string>;
export type BinaryExprType = "add" | "sub" | "mul" | "div";
export type ScalarBinaryExpr = {
  type: BinaryExprType;
  left: ScalarExprInput;
  right: ScalarExprInput;
};
export type ExprWithType<T extends string> = {
  type: T;
};
export type StringConcatExpr = {
  type: "concat";
  parts: StringExprInput[];
};
export type StringIfExpr = {
  type: "if";
  condition: BooleanExprInput;
  then: StringExprInput;
  else: StringExprInput;
};
export type StringFixedExpr = {
  type: "fixed";
  value: ScalarExprInput;
  digits: number;
};
export type BooleanNotExpr = {
  type: "not";
  value: BooleanExprInput;
};
export type BooleanScalarComparisonExpr = {
  type: "eq" | "ne" | "gt" | "gte" | "lt" | "lte";
  left: ScalarExprInput;
  right: ScalarExprInput;
};
export type ValueCallExpr = {
  type: "call";
  target: BindingRefInput;
  args?: CallArgInput[];
};
export type UnitVec2Expr = {
  type: "unit";
  value: Vec2ExprInput;
};
export type ScaleVec2Expr = {
  type: "scale";
  value: Vec2ExprInput;
  by: ScalarExprInput;
};
export type BuildExpressionKind = "boolean" | "scalar" | "string" | "vec2" | "value";

export type BaseExpressionBuildContext = {
  bindings: Bindings;
  localBindings?: LocalBindings;
  rootBinding: string;
};
export type StatementExpressionBuildContext = BaseExpressionBuildContext & {
  localBindings: LocalBindings;
};
export type ExpressionBuildContext = BaseExpressionBuildContext | StatementExpressionBuildContext;
export type ExpressionInputByKind = {
  boolean: BooleanExprInput;
  scalar: ScalarExprInput;
  string: StringExprInput;
  vec2: Vec2ExprInput;
  value: SystemArg;
};
export type ExpressionOutputByKind = {
  boolean: string;
  scalar: string;
  string: string;
  vec2: string;
  value: string;
};
export type LocalBindings = Map<string, string>;

export type BundleJsToHtmlInput = {
  htmlTemplate: string;
  jsSource: string;
};

export type BuildOutputFile = {
  text: string;
};

export type BuildResult = {
  outputFiles?: BuildOutputFile[];
};

export type BundleJsToHtml = (input: BundleJsToHtmlInput) => Promise<string> | string;

export type CompileOptions = {
  bundleJsToHtml?: BundleJsToHtml;
  htmlTemplate?: string;
};

export type PublicCompileOptions = Pick<CompileOptions, "htmlTemplate">;
