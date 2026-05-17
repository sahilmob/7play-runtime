import {
  isBuiltinScalar,
  isEntity,
  isLocalBindingTarget,
  isPointerTarget,
  isSoundControllerSystem,
  isVec2LiteralExpr,
  type GenericRefExpr,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { resolveSharedExprType, type SharedExprValueKind } from "@/services/expression-resolution";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/two-d/semantics/access";
import { resolvePointerAccess } from "@/two-d/semantics/pointer-access";

export type ExprValueKind = SharedExprValueKind | "vec2";

export function resolveExprType(expr: unknown): ExprValueKind {
  return resolveSharedExprType<"vec2">(expr, {
    resolveGenericRefExpr: resolveGenericRefExprType,
    resolveFamilyExpr: (familyExpr) => (isVec2LiteralExpr(familyExpr) ? "vec2" : "unknown"),
  });
}

function resolveGenericRefExprType(expr: GenericRefExpr): ExprValueKind {
  const target = expr.target.ref;
  if (!target) {
    const fallbackTarget = expr.target.$refText;
    if (
      expr.access.length === 0 &&
      (fallbackTarget === "dt" ||
        fallbackTarget === "time" ||
        fallbackTarget === "width" ||
        fallbackTarget === "height")
    ) {
      return "scalar";
    }
    if (fallbackTarget === "pointer") {
      const resolution = resolvePointerAccess(expr.access);
      return resolution.kind === "invalid" ? "unknown" : resolution.kind;
    }
    return "unknown";
  }

  if (isBuiltinScalar(target)) {
    return expr.access.length === 0 ? "scalar" : "unknown";
  }

  if (isLocalBindingTarget(target)) {
    return expr.access.length === 0 ? "scalar" : "unknown";
  }

  if (isEntity(target)) {
    const stateResolution = resolveStateAccess(target, expr.access);
    if (stateResolution) {
      return stateResolution.kind === "invalid" ? "unknown" : stateResolution.kind;
    }
    const resolution = resolveEntityAccess(target, expr.access);
    return resolution.kind === "invalid" ? "unknown" : resolution.kind;
  }

  if (isPointerTarget(target)) {
    const resolution = resolvePointerAccess(expr.access);
    return resolution.kind === "invalid" ? "unknown" : resolution.kind;
  }

  if (isSoundControllerSystem(target)) {
    const resolution = resolveSoundControllerAccess(expr.access);
    return resolution.kind === "invalid" ? "unknown" : resolution.kind;
  }

  const stateResolution = resolveStateAccess(target, expr.access);
  if (stateResolution) {
    return stateResolution.kind === "invalid" ? "unknown" : stateResolution.kind;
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
