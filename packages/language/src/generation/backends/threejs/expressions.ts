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
  isLocalBindingTarget,
  isLocalScalarRefExpr,
  isLtScalarExpr,
  isLteScalarExpr,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOrBooleanExpr,
  isOverlapExpr,
  isPointerTarget,
  isPropertyAccess,
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec3LiteralExpr,
  isVec3RefExpr,
  type Access,
  type AssignmentValue,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec3Expr,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";
import { getAccessMemberName } from "@/services/access-members";
import { resolveExprType } from "@/three-d/semantics/expression-resolution";
import {
  getSoundControllerBinding,
  resolveEntityBinding,
  type ThreeJsGenerationCtx,
} from "./shared";
import { buildStateAccess } from "./state";

export function buildAssignmentValue(value: AssignmentValue, ctx: ThreeJsGenerationCtx): string {
  const kind = resolveExprType(value);
  if (kind === "boolean") return buildBooleanExpression(value as BooleanExpr, ctx);
  if (kind === "string") return buildStringExpression(value as StringExpr, ctx);
  return buildScalarExpression(value as ScalarExpr, ctx);
}

export function buildBooleanExpression(
  expr: BooleanExpr | boolean,
  ctx: ThreeJsGenerationCtx,
): string {
  if (typeof expr === "boolean") return String(expr);
  if (isBooleanLiteralExpr(expr)) return String(expr.value);
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  if (isNotBooleanExpr(expr)) return `!(${buildBooleanExpression(expr.value, ctx)})`;
  if (isOrBooleanExpr(expr))
    return `${buildBooleanExpression(expr.left, ctx)} || ${buildBooleanExpression(expr.right, ctx)}`;
  if (isAndBooleanExpr(expr))
    return `${buildBooleanExpression(expr.left, ctx)} && ${buildBooleanExpression(expr.right, ctx)}`;
  if (isEqScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} === ${buildScalarExpression(expr.right, ctx)}`;
  if (isNeScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} !== ${buildScalarExpression(expr.right, ctx)}`;
  if (isGtScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} > ${buildScalarExpression(expr.right, ctx)}`;
  if (isGteScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} >= ${buildScalarExpression(expr.right, ctx)}`;
  if (isLtScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} < ${buildScalarExpression(expr.right, ctx)}`;
  if (isLteScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} <= ${buildScalarExpression(expr.right, ctx)}`;
  if (isOverlapExpr(expr))
    return `__entitiesOverlap(${expr.left.$refText}, ${expr.right.$refText})`;
  return "";
}

export function buildScalarExpression(
  expr: ScalarExpr | number,
  ctx: ThreeJsGenerationCtx,
): string {
  if (typeof expr === "number") return String(expr);
  if (isNumberLiteralExpr(expr)) return String(expr.value);
  if (isLocalScalarRefExpr(expr)) return ctx.localBindings.get(expr.local) ?? "";
  if (isAddScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} + ${buildScalarExpression(expr.right, ctx)}`;
  if (isSubScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} - ${buildScalarExpression(expr.right, ctx)}`;
  if (isMulScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} * ${buildScalarExpression(expr.right, ctx)}`;
  if (isDivScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} / ${buildScalarExpression(expr.right, ctx)}`;
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  return "";
}

export function buildStringExpression(
  expr: StringExpr | string,
  ctx: ThreeJsGenerationCtx,
): string {
  if (typeof expr === "string") return stringify(expr);
  if (isStringLiteralExpr(expr)) return stringify(expr.value);
  if (isConcatStringExpr(expr))
    return expr.parts.map((part) => buildStringExpression(part, ctx)).join(" + ");
  if (isFixedStringExpr(expr))
    return `${buildScalarExpression(expr.value, ctx)}.toFixed(${expr.digits})`;
  if (isConditionalStringExpr(expr)) {
    return `${buildBooleanExpression(expr.condition, ctx)} ? ${buildStringExpression(expr.thenValue, ctx)} : ${buildStringExpression(expr.elseValue, ctx)}`;
  }
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  return "";
}

export function buildVec3Expression(expr: Vec3Expr, ctx: ThreeJsGenerationCtx): string {
  if (isVec3LiteralExpr(expr)) {
    return `new Vector3(${buildScalarExpression(expr.x, ctx)}, ${buildScalarExpression(expr.y, ctx)}, ${buildScalarExpression(expr.z, ctx)})`;
  }
  if (isVec3RefExpr(expr)) {
    return buildGenericRef(expr.target.ref, expr.access, ctx);
  }
  return `new Vector3()`;
}

export function buildVec3Axes(expr: Vec3Expr, ctx: ThreeJsGenerationCtx): string {
  return `${buildVec3Axis(expr, "x", ctx)}, ${buildVec3Axis(expr, "y", ctx)}, ${buildVec3Axis(expr, "z", ctx)}`;
}

export function buildVec3Axis(
  expr: Vec3Expr,
  axis: "x" | "y" | "z",
  ctx: ThreeJsGenerationCtx,
): string {
  if (isVec3LiteralExpr(expr)) {
    return buildScalarExpression(expr[axis], ctx);
  }
  if (isVec3RefExpr(expr)) {
    const access = [
      ...expr.access,
      { $type: "PropertyAccess", member: { $refText: axis } } as Access,
    ];
    return buildGenericRef(expr.target.ref, access, ctx);
  }
  return "0";
}

export function buildGenericRef(
  target: unknown,
  access: readonly Access[],
  ctx: ThreeJsGenerationCtx,
): string {
  if (isBuiltinScalar(target)) {
    switch (target.name) {
      case "dt":
        return "__runtime.world.time.delta";
      case "time":
        return "__runtime.world.time.elapsed";
      default:
        return "";
    }
  }
  if (isLocalBindingTarget(target)) {
    const local = ctx.localBindings.get(target.name) ?? "";
    if (access.length === 0) {
      return local;
    }
    const [first] = access;
    const member = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
    if (member === "x" || member === "y" || member === "z") {
      return `${local}.${member}`;
    }
    return "";
  }
  if (isEntity(target)) {
    const stateAccess = buildStateAccess(target, access, ctx);
    if (stateAccess) {
      return stateAccess;
    }
    return buildEntityAccess(resolveEntityBinding(target, ctx), access);
  }
  if (isPointerTarget(target)) {
    return buildPointerAccess(access);
  }
  if (
    target &&
    typeof target === "object" &&
    "name" in target &&
    typeof (target as { name?: string }).name === "string" &&
    access.length > 0
  ) {
    const [first] = access;
    const member = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
    if (member) {
      return `${getSoundControllerBinding((target as { name: string }).name)}.${member}${member === "time" || member === "duration" ? "()" : ""}`;
    }
  }
  const stateAccess = buildStateAccess(target, access, ctx);
  if (stateAccess) {
    return stateAccess;
  }
  return "";
}

function buildPointerAccess(access: readonly Access[]): string {
  if (access.length === 0) {
    return "__runtime.world.input.pointerPosition.clone()";
  }

  const [first] = access;
  const member = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
  if (member === "x" || member === "y" || member === "z") {
    return `__runtime.world.input.pointerPosition.${member}`;
  }

  return "";
}

export function buildEntityAccess(binding: string, access: readonly Access[]): string {
  const [first, second] = access;
  const firstMember = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
  const secondMember = second && isPropertyAccess(second) ? getAccessMemberName(second) : undefined;
  switch (firstMember) {
    case "pos":
      return secondMember
        ? `Position.${secondMember}[${binding}]`
        : `new Vector3(Position.x[${binding}], Position.y[${binding}], Position.z[${binding}])`;
    case "rotate":
      return secondMember
        ? `Rotation.${secondMember}[${binding}]`
        : `new Vector3(Rotation.x[${binding}], Rotation.y[${binding}], Rotation.z[${binding}])`;
    case "scale":
      return secondMember
        ? `Scale.${secondMember}[${binding}]`
        : `new Vector3(Scale.x[${binding}], Scale.y[${binding}], Scale.z[${binding}])`;
    default:
      return "";
  }
}
