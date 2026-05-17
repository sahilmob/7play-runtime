import {
  isAccess,
  isAddScalarExpr,
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isBuiltinScalar,
  isConcatStringExpr,
  isConditionalStringExpr,
  isCallAccess,
  isDivScalarExpr,
  isEntity,
  isEqScalarExpr,
  isFixedStringExpr,
  isGenericRefExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isLocalBindingTarget,
  isLtScalarExpr,
  isLteScalarExpr,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOverlapExpr,
  isOrBooleanExpr,
  isPointerTarget,
  isSoundControllerSystem,
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec2LiteralExpr,
  type Entity,
  type CallArg,
  type BooleanExpr,
  type GenericRefExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";
import { getAccessMemberName } from "@/services/access-members";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/two-d/semantics/access";
import { getStateBinding } from "./shared";

export const buildExpression = (expr: StringExpr | string): string => {
  return buildStringExpression(expr);
};

export const buildTextExpression = (expr: StringExpr | string): string => {
  return buildTextStringExpressionWithPrecedence(expr, 0);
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

  if (isBooleanGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr, "boolean");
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

  if (isOverlapExpr(expr)) {
    return `${getOverlapEntityBinding(expr.left.$refText)}.isColliding(${getOverlapEntityBinding(expr.right.$refText)})`;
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

  if (isScalarGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr, "scalar");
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
let currentStateBinding: string | undefined;

export const withGenerationBindings = <T>(
  localBindings: Map<string, string> | undefined,
  stateBinding: string | undefined,
  callback: () => T,
): T => {
  const previousLocalBindings = currentLocalBindings;
  const previousStateBinding = currentStateBinding;
  currentLocalBindings = localBindings;
  currentStateBinding = stateBinding;
  try {
    return callback();
  } finally {
    currentLocalBindings = previousLocalBindings;
    currentStateBinding = previousStateBinding;
  }
};

export const buildVec2Expression = (expr: Vec2Expr, rootBinding: string): string => {
  if (isVec2LiteralExpr(expr)) {
    return `${rootBinding}.vec2(${buildScalarExpression(expr.x)}, ${buildScalarExpression(expr.y)})`;
  }

  if (isVec2GenericRefExpr(expr)) {
    return buildGenericRefAccess(expr, "vec2");
  }

  return "";
};

export const buildCallArgument = (arg: CallArg, rootBinding: string): string => {
  if (isBooleanLiteralExpr(arg)) {
    return buildBooleanExpression(arg);
  }

  if (
    isOrBooleanExpr(arg) ||
    isAndBooleanExpr(arg) ||
    isEqScalarExpr(arg) ||
    isNeScalarExpr(arg) ||
    isGtScalarExpr(arg) ||
    isGteScalarExpr(arg) ||
    isLtScalarExpr(arg) ||
    isLteScalarExpr(arg) ||
    isNotBooleanExpr(arg) ||
    isBooleanGenericRefExpr(arg)
  ) {
    return buildBooleanExpression(arg);
  }

  if (
    isStringLiteralExpr(arg) ||
    isConditionalStringExpr(arg) ||
    isConcatStringExpr(arg) ||
    isFixedStringExpr(arg) ||
    isStringGenericRefExpr(arg)
  ) {
    return buildStringExpression(arg);
  }

  if (isVec2LiteralExpr(arg) || isVec2GenericRefExpr(arg)) {
    return buildVec2Expression(arg, rootBinding);
  }

  if (
    isNumberLiteralExpr(arg) ||
    isAddScalarExpr(arg) ||
    isSubScalarExpr(arg) ||
    isMulScalarExpr(arg) ||
    isDivScalarExpr(arg) ||
    isScalarGenericRefExpr(arg)
  ) {
    return buildScalarExpression(arg);
  }

  return "";
};

const buildStringExpression = (expr: StringExpr | string): string => {
  return buildStringExpressionWithPrecedence(expr, 0);
};

const buildTextStringExpressionWithPrecedence = (
  expr: StringExpr | string,
  parentPrecedence: number,
): string => {
  if (typeof expr === "string") {
    return stringify(escapeKaplayTextLiteral(expr));
  }

  if (isStringLiteralExpr(expr)) {
    return stringify(escapeKaplayTextLiteral(expr.value));
  }

  if (isConditionalStringExpr(expr)) {
    return wrapForPrecedence(
      `(${buildBooleanExpression(expr.condition)}) ? ${buildTextStringExpressionWithPrecedence(expr.thenValue, 0)} : ${buildTextStringExpressionWithPrecedence(expr.elseValue, 0)}`,
      0,
      parentPrecedence,
    );
  }

  if (isConcatStringExpr(expr)) {
    return wrapForPrecedence(
      expr.parts.map((part) => buildTextStringExpressionWithPrecedence(part, 1)).join(" + "),
      1,
      parentPrecedence,
    );
  }

  if (isFixedStringExpr(expr)) {
    return `(${buildScalarExpression(expr.value)}).toFixed(${expr.digits})`;
  }

  if (isStringGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr, "string");
  }

  return "";
};

const buildStringExpressionWithPrecedence = (
  expr: StringExpr | string,
  parentPrecedence: number,
): string => {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  if (isStringLiteralExpr(expr)) {
    return stringify(expr.value);
  }

  if (isConditionalStringExpr(expr)) {
    return wrapForPrecedence(
      `(${buildBooleanExpression(expr.condition)}) ? ${buildStringExpressionWithPrecedence(expr.thenValue, 0)} : ${buildStringExpressionWithPrecedence(expr.elseValue, 0)}`,
      0,
      parentPrecedence,
    );
  }

  if (isConcatStringExpr(expr)) {
    return wrapForPrecedence(
      expr.parts.map((part) => buildStringExpressionWithPrecedence(part, 1)).join(" + "),
      1,
      parentPrecedence,
    );
  }

  if (isFixedStringExpr(expr)) {
    return `(${buildScalarExpression(expr.value)}).toFixed(${expr.digits})`;
  }

  if (isStringGenericRefExpr(expr)) {
    return buildGenericRefAccess(expr, "string");
  }

  return "";
};

function getSoundControllerBinding(name: string): string {
  return `soundController_${name}`;
}

function isBooleanGenericRefExpr(expr: unknown): expr is GenericRefExpr & BooleanExpr {
  return isGenericRefExpr(expr) && resolveRefKind(expr) === "boolean";
}

function isScalarGenericRefExpr(expr: unknown): expr is GenericRefExpr & ScalarExpr {
  return isGenericRefExpr(expr) && resolveRefKind(expr) === "scalar";
}

function isVec2GenericRefExpr(expr: unknown): expr is GenericRefExpr & Vec2Expr {
  return isGenericRefExpr(expr) && resolveRefKind(expr) === "vec2";
}

function isStringGenericRefExpr(expr: unknown): expr is GenericRefExpr & StringExpr {
  return isGenericRefExpr(expr) && resolveRefKind(expr) === "string";
}

function buildGenericRefAccess(
  expr: { target: { $refText: string; ref?: unknown }; access: unknown[] },
  expected: "scalar" | "boolean" | "string" | "vec2",
): string {
  const target = expr.target.ref;
  if (target === undefined) {
    const fallbackTarget = expr.target.$refText;
    if (expected === "scalar" && expr.access.length === 0) {
      const localBindings = currentLocalBindings;
      const fallbackBinding = localBindings?.get(fallbackTarget);
      if (fallbackBinding) {
        return fallbackBinding;
      }
    }
    if (
      expected === "scalar" &&
      expr.access.length === 0 &&
      (fallbackTarget === "dt" ||
        fallbackTarget === "time" ||
        fallbackTarget === "width" ||
        fallbackTarget === "height")
    ) {
      return buildBuiltinScalar(fallbackTarget);
    }
    throw new Error(`Unknown reference target: ${fallbackTarget}`);
  }

  if (isBuiltinScalar(target)) {
    if (expected !== "scalar") {
      throw new Error(`Builtin scalar '${target.name}' cannot be used as ${expected}.`);
    }
    if (expr.access.length > 0) {
      throw new Error(`Builtin scalar '${target.name}' does not support property or call access.`);
    }
    return buildBuiltinScalar(target.name);
  }

  if (isLocalBindingTarget(target)) {
    if (expected !== "scalar" || expr.access.length > 0) {
      throw new Error(`Local '${target.name}' cannot be used as ${expected}.`);
    }
    return getLocalBinding(target.name);
  }

  if (isEntity(target)) {
    const stateResolution = resolveStateAccess(
      target,
      expr.access as Parameters<typeof resolveStateAccess>[1],
    );
    if (stateResolution) {
      if (stateResolution.kind === expected) {
        return buildEntityStateAccess(target, expr.access);
      }
      if (stateResolution.kind === "invalid") {
        throw new Error(stateResolution.message);
      }
    }
    const resolution = resolveEntityAccess(
      target,
      expr.access as Parameters<typeof resolveEntityAccess>[1],
    );
    if (resolution.kind === expected) {
      return `${expr.target.$refText}${buildAccessSuffix(expr.access)}`;
    }
    throw new Error(
      getInvalidReferenceResolutionMessage(expr.target.$refText, resolution, expected),
    );
  }

  if (isPointerTarget(target)) {
    if (expected === "vec2" && expr.access.length === 0) {
      return buildPointerVector();
    }
    if (expected === "scalar" && expr.access.length === 1) {
      return `${buildPointerVector()}${buildAccessSuffix(expr.access)}`;
    }
    throw new Error(`Pointer cannot be used as ${expected}.`);
  }

  if (isSoundControllerSystem(target)) {
    const resolution = resolveSoundControllerAccess(
      expr.access as Parameters<typeof resolveSoundControllerAccess>[0],
    );
    if (resolution.kind === expected) {
      return `${getSoundControllerBinding(expr.target.$refText)}${buildAccessSuffix(expr.access)}`;
    }
    throw new Error(
      getInvalidReferenceResolutionMessage(expr.target.$refText, resolution, expected),
    );
  }

  const stateResolution = resolveStateAccess(
    target,
    expr.access as Parameters<typeof resolveStateAccess>[1],
  );
  if (stateResolution) {
    if (stateResolution.kind === expected) {
      if (!currentStateBinding) {
        throw new Error("State binding is not available in the current generation context.");
      }
      const member = getAccessMemberName(
        expr.access[0] as Parameters<typeof getAccessMemberName>[0],
      );
      if (!member) {
        throw new Error("Unknown state binding member.");
      }
      return `${currentStateBinding}.${member}`;
    }

    if (stateResolution.kind === "invalid") {
      throw new Error(stateResolution.message);
    }
  }

  throw new Error(`Unsupported reference target: ${expr.target.$refText}`);
}

function buildAccessSuffix(accesses: unknown[]): string {
  return accesses
    .filter(isAccess)
    .map((access) => {
      const member = getAccessMemberName(access);
      if (!member) {
        throw new Error("Unknown access member.");
      }
      if (isCallAccess(access)) {
        return `.${member}()`;
      }
      return `.${member}`;
    })
    .join("");
}

function buildBuiltinScalar(name: string): string {
  switch (name) {
    case "dt":
      return "root.dt()";
    case "time":
      return "root.time()";
    case "width":
      return "root.width()";
    case "height":
      return "root.height()";
    default:
      throw new Error(`Unknown builtin scalar: ${name}`);
  }
}

function getInvalidReferenceResolutionMessage(
  target: string,
  resolution:
    | ReturnType<typeof resolveEntityAccess>
    | ReturnType<typeof resolveSoundControllerAccess>
    | ReturnType<typeof resolveStateAccess>
    | undefined,
  expected: "scalar" | "boolean" | "string" | "vec2",
): string {
  if (!resolution) {
    return `Unsupported reference target: ${target}.`;
  }

  if (resolution.kind === "invalid" && "message" in resolution) {
    return resolution.message;
  }

  return `Reference '${target}' resolved to ${resolution.kind}, expected ${expected}.`;
}

function resolveRefKind(expr: {
  target: { ref?: unknown; $refText?: string };
  access: Parameters<typeof resolveEntityAccess>[1];
}): "scalar" | "boolean" | "string" | "vec2" | "invalid" {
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
    return "invalid";
  }

  if (isBuiltinScalar(target)) {
    return expr.access.length === 0 ? "scalar" : "invalid";
  }

  if (isLocalBindingTarget(target)) {
    return expr.access.length === 0 ? "scalar" : "invalid";
  }

  if (isEntity(target)) {
    const stateResolution = resolveStateAccess(target, expr.access);
    if (stateResolution) {
      return stateResolution.kind;
    }
    return resolveEntityAccess(target, expr.access).kind;
  }

  if (isPointerTarget(target)) {
    if (expr.access.length === 0) {
      return "vec2";
    }

    return expr.access.length === 1 ? "scalar" : "invalid";
  }

  if (isSoundControllerSystem(target)) {
    return resolveSoundControllerAccess(expr.access).kind;
  }

  const stateResolution = resolveStateAccess(target, expr.access);
  if (stateResolution) {
    return stateResolution.kind;
  }

  return "invalid";
}

function buildPointerVector(): string {
  return "root.toWorld(root.mousePos())";
}

function buildEntityStateAccess(entity: Entity, access: readonly unknown[]): string {
  const stateBinding = getStateBinding(entity);
  const member = getAccessMemberName(access[1] as Parameters<typeof getAccessMemberName>[0]);
  if (!member) {
    throw new Error("Unknown state binding member.");
  }
  return `${stateBinding}.${member}`;
}

function getOverlapEntityBinding(refText: string | undefined): string {
  if (!refText) {
    throw new Error("Overlap expressions require named entity references.");
  }

  return refText;
}

function escapeKaplayTextLiteral(value: string): string {
  return value.replace(/(?<!\\)\[/g, "\\[").replace(/(?<!\\)\]/g, "\\]");
}
