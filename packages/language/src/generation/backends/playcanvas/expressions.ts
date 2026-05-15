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
  isOverlapExpr,
  isOrBooleanExpr,
  isSoundControllerSystem,
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec3LiteralExpr,
  isVec3RefExpr,
  type Access,
  type BooleanExpr,
  type Entity,
  type ScalarExpr,
  type StringExpr,
  type Vec3Expr,
} from "@/generated/ast";
import {
  APP_BINDING,
  DT_BINDING,
  TIME_BINDING,
  type PlayCanvasGenerationCtx,
  getEntityBinding,
  getStateBinding,
} from "@/generation/backends/playcanvas/shared";
import { getSoundControllerVarName, stringify } from "@/lib/helpers";
import { getAccessMemberName } from "@/services/access-members";
import { resolveStateAccess } from "@/services/state";

export const buildBooleanExpression = (expr: BooleanExpr | boolean, ctx: PlayCanvasGenerationCtx) =>
  buildBooleanExpressionWithPrecedence(expr, ctx, 0);

export const buildScalarExpression = (expr: ScalarExpr | number, ctx: PlayCanvasGenerationCtx) =>
  buildScalarExpressionWithPrecedence(expr, ctx, 0);

export const buildStringExpression = (expr: StringExpr | string, ctx: PlayCanvasGenerationCtx) =>
  buildStringExpressionWithPrecedence(expr, ctx, 0);

export const buildVec3Expression = (expr: Vec3Expr, ctx: PlayCanvasGenerationCtx): string => {
  if (isVec3LiteralExpr(expr)) {
    return `new pc.Vec3(${buildScalarExpression(expr.x, ctx)}, ${buildScalarExpression(expr.y, ctx)}, ${buildScalarExpression(expr.z, ctx)})`;
  }

  if (isVec3RefExpr(expr)) {
    return buildVec3RefAccess(expr.target.ref, expr.access);
  }

  return "";
};

function buildBooleanExpressionWithPrecedence(
  expr: BooleanExpr | boolean,
  ctx: PlayCanvasGenerationCtx,
  parentPrecedence: number,
): string {
  if (typeof expr === "boolean") {
    return String(expr);
  }

  if (isBooleanLiteralExpr(expr)) {
    return String(expr.value);
  }

  if (isGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr.target.ref, expr.access, ctx);
  }

  if (isOrBooleanExpr(expr)) {
    return wrapForPrecedence(
      `${buildBooleanExpressionWithPrecedence(expr.left, ctx, 1)} || ${buildBooleanExpressionWithPrecedence(expr.right, ctx, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isAndBooleanExpr(expr)) {
    return wrapForPrecedence(
      `${buildBooleanExpressionWithPrecedence(expr.left, ctx, 2)} && ${buildBooleanExpressionWithPrecedence(expr.right, ctx, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isEqScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} === ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isOverlapExpr(expr)) {
    ctx.helperRegistry.add("overlap");
    return `__entitiesOverlap(${getOverlapEntityBinding(expr.left.$refText)}, ${getOverlapEntityBinding(expr.right.$refText)})`;
  }

  if (isNeScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} !== ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isGtScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} > ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isGteScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} >= ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isLtScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} < ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isLteScalarExpr(expr)) {
    return `${buildScalarExpression(expr.left, ctx)} <= ${buildScalarExpression(expr.right, ctx)}`;
  }

  if (isNotBooleanExpr(expr)) {
    return wrapForPrecedence(
      `!(${buildBooleanExpressionWithPrecedence(expr.value, ctx, 0)})`,
      3,
      parentPrecedence,
    );
  }

  return "";
}

function buildScalarExpressionWithPrecedence(
  expr: ScalarExpr | number,
  ctx: PlayCanvasGenerationCtx,
  parentPrecedence: number,
): string {
  if (typeof expr === "number") {
    return String(expr);
  }

  if (isNumberLiteralExpr(expr)) {
    return String(expr.value);
  }

  if (isAddScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, ctx, 1)} + ${buildScalarExpressionWithPrecedence(expr.right, ctx, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isSubScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, ctx, 1)} - ${buildScalarExpressionWithPrecedence(expr.right, ctx, 1)}`,
      1,
      parentPrecedence,
    );
  }

  if (isMulScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, ctx, 2)} * ${buildScalarExpressionWithPrecedence(expr.right, ctx, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isDivScalarExpr(expr)) {
    return wrapForPrecedence(
      `${buildScalarExpressionWithPrecedence(expr.left, ctx, 2)} / ${buildScalarExpressionWithPrecedence(expr.right, ctx, 2)}`,
      2,
      parentPrecedence,
    );
  }

  if (isLocalScalarRefExpr(expr)) {
    return getLocalBinding(expr.local, ctx);
  }

  if (isGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr.target.ref, expr.access, ctx);
  }

  return "";
}

function buildStringExpressionWithPrecedence(
  expr: StringExpr | string,
  ctx: PlayCanvasGenerationCtx,
  parentPrecedence: number,
): string {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  if (isStringLiteralExpr(expr)) {
    return stringify(expr.value);
  }

  if (isConcatStringExpr(expr)) {
    return wrapForPrecedence(
      expr.parts.map((part) => buildStringExpressionWithPrecedence(part, ctx, 1)).join(" + "),
      1,
      parentPrecedence,
    );
  }

  if (isFixedStringExpr(expr)) {
    return `${buildScalarExpression(expr.value, ctx)}.toFixed(${expr.digits})`;
  }

  if (isConditionalStringExpr(expr)) {
    return wrapForPrecedence(
      `${buildBooleanExpression(expr.condition, ctx)} ? ${buildStringExpressionWithPrecedence(expr.thenValue, ctx, 0)} : ${buildStringExpressionWithPrecedence(expr.elseValue, ctx, 0)}`,
      0,
      parentPrecedence,
    );
  }

  if (isGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr.target.ref, expr.access, ctx);
  }

  return "";
}

function buildGenericRefAccess(
  target: unknown,
  access: readonly Access[],
  ctx: PlayCanvasGenerationCtx,
): string {
  if (isBuiltinScalar(target)) {
    switch (target.name) {
      case "dt":
        return DT_BINDING;
      case "time":
        return TIME_BINDING;
      case "width":
        return `${APP_BINDING}.graphicsDevice.width`;
      case "height":
        return `${APP_BINDING}.graphicsDevice.height`;
      default:
        return "";
    }
  }

  if (isEntity(target)) {
    const stateResolution = resolveStateAccess(target, access);
    if (stateResolution && stateResolution.kind !== "invalid") {
      const member = getAccessMemberName(access[1]);
      return member ? `${getStateBinding(target as Entity)}.${member}` : "";
    }
    return buildEntityAccess(getEntityBinding(target), access);
  }

  if (isSoundControllerSystem(target)) {
    return buildSoundControllerAccess(getSoundControllerVarName(target.name), access);
  }

  const stateResolution = resolveStateAccess(target, access);
  if (stateResolution && stateResolution.kind !== "invalid") {
    const member = getAccessMemberName(access[0]);
    return member ? `${getStateBinding(ctx.entity)}.${member}` : "";
  }

  void ctx;
  return "";
}

function buildVec3RefAccess(target: unknown, access: readonly Access[]): string {
  if (isEntity(target)) {
    return buildEntityAccess(getEntityBinding(target), access);
  }

  return "";
}

function buildSoundControllerAccess(binding: string, access: readonly Access[]): string {
  const [first] = access;
  const member = first ? getAccessMemberName(first) : undefined;

  switch (member) {
    case "paused":
    case "volume":
    case "speed":
      return `${binding}.${member}`;
    case "time":
    case "duration":
      return `${binding}.${member}()`;
    default:
      return "";
  }
}

function buildEntityAccess(entityBinding: string, access: readonly Access[]): string {
  const [first, second] = access;
  const firstMember = first ? getAccessMemberName(first) : undefined;
  const secondMember = second ? getAccessMemberName(second) : undefined;

  switch (firstMember) {
    case "pos":
      return secondMember
        ? `${entityBinding}.getLocalPosition().${secondMember}`
        : `${entityBinding}.getLocalPosition().clone()`;
    case "rotate":
      return secondMember
        ? `${entityBinding}.getLocalEulerAngles().${secondMember}`
        : `${entityBinding}.getLocalEulerAngles().clone()`;
    case "scale":
      return secondMember
        ? `${entityBinding}.getLocalScale().${secondMember}`
        : `${entityBinding}.getLocalScale().clone()`;
    default:
      return "";
  }
}

function getOverlapEntityBinding(refText: string | undefined): string {
  if (!refText) {
    throw new Error("Overlap expressions require named entity references.");
  }

  return refText;
}

function getLocalBinding(local: string, ctx: PlayCanvasGenerationCtx): string {
  const binding = ctx.localBindings.get(local);
  if (!binding) {
    throw new Error(`Unknown local binding: ${local}`);
  }

  return binding;
}

function wrapForPrecedence(
  source: string,
  expressionPrecedence: number,
  parentPrecedence: number,
): string {
  return expressionPrecedence < parentPrecedence ? `(${source})` : source;
}
