import {
  isBuiltinScalar,
  isEntity,
  isLocalBindingTarget,
  isPointerTarget,
  isSoundControllerSystem,
  isStringLiteralExpr,
  isVec3LiteralExpr,
  isVec3RefExpr,
  type GenericRefExpr,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec3Expr,
} from "@/generated/ast";
import { resolveSharedExprType, type SharedExprValueKind } from "@/services/expression-resolution";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/three-d/semantics/access";
import { resolvePointerAccess } from "@/three-d/semantics/pointer-access";

export type ExprValueKind = SharedExprValueKind | "vec3";

export function resolveExprType(expr: unknown): ExprValueKind {
  return resolveSharedExprType<"vec3">(expr, {
    resolveGenericRefExpr: resolveGenericRefExprType,
    resolveFamilyExpr: (familyExpr) => {
      if (isVec3LiteralExpr(familyExpr)) {
        return "vec3";
      }

      if (isVec3RefExpr(familyExpr)) {
        return resolveVec3RefExprType(familyExpr);
      }

      if (isStringLiteralExpr(familyExpr)) {
        return "string";
      }

      return "unknown";
    },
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
    const localKind = (target as { valueKind?: ExprValueKind }).valueKind ?? "scalar";
    if (expr.access.length === 0) {
      return localKind;
    }
    if (
      localKind === "vec3" &&
      expr.access.length === 1 &&
      "member" in expr.access[0] &&
      expr.access[0].member?.$refText &&
      ["x", "y", "z"].includes(expr.access[0].member.$refText)
    ) {
      return "scalar";
    }
    return "unknown";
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

function resolveVec3RefExprType(expr: {
  target: { ref?: unknown; $refText?: string };
  access: Parameters<typeof resolveEntityAccess>[1];
}): ExprValueKind {
  const target = expr.target.ref;
  if (!target) {
    return "unknown";
  }

  if (isLocalBindingTarget(target)) {
    const localKind = (target as { valueKind?: ExprValueKind }).valueKind ?? "scalar";
    if (expr.access.length === 0) {
      return localKind;
    }
    if (
      localKind === "vec3" &&
      expr.access.length === 1 &&
      "member" in expr.access[0] &&
      expr.access[0].member?.$refText &&
      ["x", "y", "z"].includes(expr.access[0].member.$refText)
    ) {
      return "scalar";
    }
    return "unknown";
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

export function isVec3ExprLike(expr: unknown): expr is Vec3Expr {
  return resolveExprType(expr) === "vec3";
}
