import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isBuiltinScalar,
  isConcatStringExpr,
  isConditionalStringExpr,
  isDivScalarExpr,
  isEntity,
  isEqScalarExpr,
  isFixedStringExpr,
  isGenericRefExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isLocalScalarRefExpr,
  isLtScalarExpr,
  isLteScalarExpr,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOrBooleanExpr,
  isSoundControllerSystem,
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec2LiteralExpr,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { resolveControllerAccess, resolveEntityAccess } from "@/two-d/semantics/access";

export type ExprValueKind = "scalar" | "boolean" | "string" | "vec2" | "void" | "unknown";

export function resolveExprType(expr: unknown): ExprValueKind {
  if (typeof expr === "number") {
    return "scalar";
  }

  if (typeof expr === "boolean") {
    return "boolean";
  }

  if (typeof expr === "string") {
    return "string";
  }

  if (
    isNumberLiteralExpr(expr) ||
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr) ||
    isLocalScalarRefExpr(expr)
  ) {
    return "scalar";
  }

  if (isGenericRefExpr(expr)) {
    return resolveGenericRefExprType(expr);
  }

  if (
    isBooleanLiteralExpr(expr) ||
    isNotBooleanExpr(expr) ||
    isOrBooleanExpr(expr) ||
    isAndBooleanExpr(expr) ||
    isEqScalarExpr(expr) ||
    isNeScalarExpr(expr) ||
    isGtScalarExpr(expr) ||
    isGteScalarExpr(expr) ||
    isLtScalarExpr(expr) ||
    isLteScalarExpr(expr)
  ) {
    return "boolean";
  }

  if (
    isStringLiteralExpr(expr) ||
    isConditionalStringExpr(expr) ||
    isConcatStringExpr(expr) ||
    isFixedStringExpr(expr)
  ) {
    return "string";
  }

  if (isVec2LiteralExpr(expr)) {
    return "vec2";
  }

  return "unknown";
}

function resolveGenericRefExprType(expr: {
  target: { ref?: unknown; $refText?: string };
  access: Parameters<typeof resolveEntityAccess>[1];
}): ExprValueKind {
  const target = expr.target.ref;
  if (!target) {
    const fallbackTarget = expr.target.$refText;
    if (
      expr.access.length === 0 &&
      (fallbackTarget === "dt" || fallbackTarget === "width" || fallbackTarget === "height")
    ) {
      return "scalar";
    }
    return "unknown";
  }

  if (isBuiltinScalar(target)) {
    return expr.access.length === 0 ? "scalar" : "unknown";
  }

  if (isEntity(target)) {
    const resolution = resolveEntityAccess(target, expr.access);
    return resolution.kind === "invalid" ? "unknown" : resolution.kind;
  }

  if (isSoundControllerSystem(target)) {
    const resolution = resolveControllerAccess(expr.access);
    return resolution.kind === "invalid" ? "unknown" : resolution.kind;
  }

  return "unknown";
}

export function isScalarExprLike(expr: unknown): expr is ScalarExpr {
  return resolveExprType(expr) === "scalar";
}

export function isBooleanExprLike(expr: unknown): expr is BooleanExpr {
  return resolveExprType(expr) === "boolean";
}

export function isStringExprLike(expr: unknown): expr is StringExpr {
  return resolveExprType(expr) === "string";
}

export function isVec2ExprLike(expr: unknown): expr is Vec2Expr {
  return resolveExprType(expr) === "vec2";
}
