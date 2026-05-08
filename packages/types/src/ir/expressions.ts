import type { InputKey, NodeBase } from "@/ir/shared";
import type { BindingRef } from "@/ir/references";

export type ScalarLiteralExpression = NodeBase<"ScalarLiteralExpression"> & {
  value: number;
};

export type DtExpression = NodeBase<"DtExpression">;
export type WidthExpression = NodeBase<"WidthExpression">;
export type HeightExpression = NodeBase<"HeightExpression">;

export type ScalarBinaryOperator = "add" | "sub" | "mul" | "div";

export type ScalarBinaryExpression = NodeBase<"ScalarBinaryExpression"> & {
  operator: ScalarBinaryOperator;
  left: ScalarExpression;
  right: ScalarExpression;
};

export type BooleanLiteralExpression = NodeBase<"BooleanLiteralExpression"> & {
  value: boolean;
};

export type IsKeyDownExpression = NodeBase<"IsKeyDownExpression"> & {
  key: InputKey;
};

export type NotExpression = NodeBase<"NotExpression"> & {
  value: BooleanExpression;
};

export type ScalarComparisonOperator = "eq" | "ne" | "gt" | "gte" | "lt" | "lte";

export type ScalarComparisonExpression = NodeBase<"ScalarComparisonExpression"> & {
  operator: ScalarComparisonOperator;
  left: ScalarExpression;
  right: ScalarExpression;
};

export type Vec2LiteralExpression = NodeBase<"Vec2LiteralExpression"> & {
  x: number;
  y: number;
};

export type Vec2ConstructorExpression = NodeBase<"Vec2ConstructorExpression"> & {
  x: ScalarExpression;
  y: ScalarExpression;
};

export type CenterExpression = NodeBase<"CenterExpression">;

export type UnitVec2Expression = NodeBase<"UnitVec2Expression"> & {
  value: Vec2Expression;
};

export type ScaleVec2Expression = NodeBase<"ScaleVec2Expression"> & {
  value: Vec2Expression;
  by: ScalarExpression;
};

export type StringLiteralExpression = NodeBase<"StringLiteralExpression"> & {
  value: string;
};

export type ConcatExpression = NodeBase<"ConcatExpression"> & {
  parts: StringExpression[];
};

export type StringIfExpression = NodeBase<"StringIfExpression"> & {
  condition: BooleanExpression;
  then: StringExpression;
  else: StringExpression;
};

export type FixedStringExpression = NodeBase<"FixedStringExpression"> & {
  value: ScalarExpression;
  digits: number;
};

export type ValueCallExpression = NodeBase<"ValueCallExpression"> & {
  target: BindingRef;
  args?: ValueExpression[];
};

export type ScalarExpression =
  | ScalarLiteralExpression
  | BindingRef
  | DtExpression
  | WidthExpression
  | HeightExpression
  | ScalarBinaryExpression
  | ValueCallExpression;

export type BooleanExpression =
  | BooleanLiteralExpression
  | BindingRef
  | IsKeyDownExpression
  | NotExpression
  | ScalarComparisonExpression
  | ValueCallExpression;

export type StringExpression =
  | StringLiteralExpression
  | BindingRef
  | ConcatExpression
  | StringIfExpression
  | FixedStringExpression
  | ValueCallExpression;

export type Vec2Expression =
  | BindingRef
  | Vec2LiteralExpression
  | Vec2ConstructorExpression
  | CenterExpression
  | UnitVec2Expression
  | ScaleVec2Expression
  | ValueCallExpression;

export type ValueExpression =
  | ScalarExpression
  | BooleanExpression
  | StringExpression
  | Vec2Expression;
