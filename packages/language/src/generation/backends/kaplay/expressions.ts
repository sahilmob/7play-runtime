import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isConcatStringExpr,
  isDivScalarExpr,
  isDtScalarExpr,
  isEntityScalarRefExpr,
  isEntityVec2RefExpr,
  isEqScalarExpr,
  isFixedStringExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isHeightScalarExpr,
  isLocalScalarRefExpr,
  isLtScalarExpr,
  isLteScalarExpr,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOrBooleanExpr,
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec2LiteralExpr,
  isVec2CallArg,
  isWidthScalarExpr,
  type CallArg,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export const buildExpression = (expr: StringExpr | string): string => {
  return buildStringExpression(expr);
};

export const buildBooleanExpression = (expr: BooleanExpr | boolean): string => {
  return buildBooleanExpressionWithPrecedence(expr, 0);
};

const buildBooleanExpressionWithPrecedence = (
  expr: BooleanExpr | boolean,
  parentPrecedence: number,
): string => {
  if (typeof expr === "boolean") {
    return String(expr);
  }

  if (isBooleanLiteralExpr(expr)) {
    return String(expr.value);
  }

  if (isOrBooleanExpr(expr)) {
    return wrapForPrecedence(
      `${buildBooleanExpressionWithPrecedence(expr.left, 1)} || ${buildBooleanExpressionWithPrecedence(expr.right, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isAndBooleanExpr(expr)) {
    return wrapForPrecedence(
      `${buildBooleanExpressionWithPrecedence(expr.left, 2)} && ${buildBooleanExpressionWithPrecedence(expr.right, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isEqScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} === ${buildScalarExpression(expr.right)}`;
  }

  if (isNeScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} !== ${buildScalarExpression(expr.right)}`;
  }

  if (isGtScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} > ${buildScalarExpression(expr.right)}`;
  }

  if (isGteScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} >= ${buildScalarExpression(expr.right)}`;
  }

  if (isLtScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} < ${buildScalarExpression(expr.right)}`;
  }

  if (isLteScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left)} <= ${buildScalarExpression(expr.right)}`;
  }

  if (isNotBooleanExpr(expr)) {
    return wrapForPrecedence(
      `!(${buildBooleanExpressionWithPrecedence(expr.value, 0)})`,
      3,
      parentPrecedence,
    );
  }

  return "";
};

export const buildScalarExpression = (expr: ScalarExpr | number): string => {
  return buildScalarExpressionWithPrecedence(expr, 0);
};

const buildScalarExpressionWithPrecedence = (
  expr: ScalarExpr | number,
  parentPrecedence: number,
): string => {
  if (typeof expr === "number") {
    return String(expr);
  }

  if (isNumberLiteralExpr(expr)) {
    return String(expr.value);
  }

  if (isAddScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, 1)} + ${buildScalarExpressionWithPrecedence(expr.right, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isSubScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, 1)} - ${buildScalarExpressionWithPrecedence(expr.right, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isMulScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, 2)} * ${buildScalarExpressionWithPrecedence(expr.right, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isDivScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, 2)} / ${buildScalarExpressionWithPrecedence(expr.right, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isDtScalarExpr(expr)) {
    return `root.dt()`;
  }

  if (isEntityScalarRefExpr(expr)) {
    return `${expr.entity.$refText}.${expr.property}`;
  }

  if (isLocalScalarRefExpr(expr)) {
    return getLocalBinding(expr.local);
  }

  if (isWidthScalarExpr(expr)) {
    return `root.width()`;
  }

  if (isHeightScalarExpr(expr)) {
    return `root.height()`;
  }

  return "";
};

function wrapForPrecedence(
  source: string,
  expressionPrecedence: number,
  parentPrecedence: number,
): string {
  return expressionPrecedence < parentPrecedence ? `(${source})` : source;
}

const getLocalBinding = (local: string): string => {
  const localBindings = currentLocalBindings;
  if (!localBindings) {
    throw new Error(`Unknown local binding: ${local}`);
  }

  const binding = localBindings.get(local);
  if (!binding) {
    throw new Error(`Unknown local binding: ${local}`);
  }

  return binding;
};

let currentLocalBindings: Map<string, string> | undefined;

export const withLocalBindings = <T>(
  localBindings: Map<string, string> | undefined,
  callback: () => T,
): T => {
  const previous = currentLocalBindings;
  currentLocalBindings = localBindings;
  try {
    return callback();
  } finally {
    currentLocalBindings = previous;
  }
};

export const buildVec2Expression = (expr: Vec2Expr, rootBinding: string): string => {
  if (isVec2LiteralExpr(expr)) {
    return `${rootBinding}.vec2(${buildScalarExpression(expr.x)}, ${buildScalarExpression(expr.y)})`;
  }

  if (isEntityVec2RefExpr(expr)) {
    return `${expr.entity.$refText}.${expr.property}`;
  }

  return "";
};

export const buildCallArgument = (arg: CallArg, rootBinding: string): string => {
  if (isBooleanLiteralExpr(arg)) {
    return buildBooleanExpression(arg);
  }

  if (
    isEqScalarExpr(arg) ||
    isNeScalarExpr(arg) ||
    isGtScalarExpr(arg) ||
    isGteScalarExpr(arg) ||
    isLtScalarExpr(arg) ||
    isLteScalarExpr(arg) ||
    isNotBooleanExpr(arg)
  ) {
    return buildBooleanExpression(arg);
  }

  if (isStringLiteralExpr(arg) || isConcatStringExpr(arg) || isFixedStringExpr(arg)) {
    return buildStringExpression(arg);
  }

  if (isVec2CallArg(arg)) {
    return buildVec2Expression(arg.value, rootBinding);
  }

  if (
    isNumberLiteralExpr(arg) ||
    isAddScalarExpr(arg) ||
    isSubScalarExpr(arg) ||
    isMulScalarExpr(arg) ||
    isDivScalarExpr(arg) ||
    isDtScalarExpr(arg) ||
    isEntityScalarRefExpr(arg) ||
    isLocalScalarRefExpr(arg) ||
    isWidthScalarExpr(arg) ||
    isHeightScalarExpr(arg)
  ) {
    return buildScalarExpression(arg);
  }

  return "";
};

const buildStringExpression = (expr: StringExpr | string): string => {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  if (isStringLiteralExpr(expr)) {
    return stringify(expr.value);
  }

  if (isConcatStringExpr(expr)) {
    return expr.parts.map(buildStringExpression).join(" + ");
  }

  if (isFixedStringExpr(expr)) {
    return `${buildScalarExpression(expr.value)}.toFixed(${expr.digits})`;
  }

  return "";
};
