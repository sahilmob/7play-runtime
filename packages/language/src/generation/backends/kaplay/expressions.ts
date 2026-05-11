import {
  isAccess,
  isAddScalarExpr,
  isAndBooleanExpr,
  isBareScalarRefExpr,
  isBooleanLiteralExpr,
  isBuiltinScalar,
  isControllerAccessExpr,
  isControllerBooleanRefExpr,
  isControllerScalarRefExpr,
  isConcatStringExpr,
  isConditionalStringExpr,
  isCallAccess,
  isDivScalarExpr,
  isEntity,
  isEntityAccessExpr,
  isEqScalarExpr,
  isFixedStringExpr,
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
  isStringLiteralExpr,
  isSubScalarExpr,
  isVec2LiteralExpr,
  isVec2CallArg,
  type CallArg,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";
import { resolveControllerAccess, resolveEntityAccess } from "@/semantics/access";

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

  if (isBooleanControllerAccessExpr(expr)) {
    return `${getSoundControllerBinding(expr.controller.$refText)}.${expr.access[0]!.member}`;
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

  if (isControllerAccessExpr(expr)) {
    throw new Error(getInvalidControllerAccessMessage(expr));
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

  if (isLocalScalarRefExpr(expr)) {
    return getLocalBinding(expr.local);
  }

  if (isBareScalarRefExpr(expr)) {
    const target = expr.target.ref;
    if (target === undefined) {
      const fallbackTarget = expr.target.$refText;
      if (
        expr.access.length === 0 &&
        (fallbackTarget === "dt" || fallbackTarget === "width" || fallbackTarget === "height")
      ) {
        return buildBuiltinScalar(fallbackTarget);
      }
      throw new Error(`Unknown scalar target: ${fallbackTarget}`);
    }

    if (isBuiltinScalar(target)) {
      if (expr.access.length > 0) {
        throw new Error(
          `Builtin scalar '${target.name}' does not support property or call access.`,
        );
      }
      return buildBuiltinScalar(target.name);
    }

    if (isEntity(target)) {
      const resolution = resolveEntityAccess(target, expr.access);
      if (resolution.kind === "scalar") {
        return buildScalarTargetAccess(expr.target.$refText, expr.access);
      }
      throw new Error(getInvalidBareScalarRefMessage(expr.target.$refText, resolution));
    }
  }

  if (isControllerScalarRefExpr(expr)) {
    const resolution = resolveControllerAccess(expr.access);
    if (resolution.kind === "scalar") {
      return `${getSoundControllerBinding(expr.controller.$refText)}${buildAccessSuffix(expr.access)}`;
    }
    throw new Error(getInvalidControllerAccessResolutionMessage(resolution));
  }

  if (isEntityAccessExpr(expr)) {
    throw new Error(getInvalidEntityAccessMessage(expr));
  }

  if (isControllerAccessExpr(expr)) {
    throw new Error(getInvalidControllerAccessMessage(expr));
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

  if (isVec2EntityAccessExpr(expr)) {
    return buildEntityAccess(expr);
  }

  if (isEntityAccessExpr(expr)) {
    throw new Error(getInvalidEntityAccessMessage(expr));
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
    isBooleanControllerAccessExpr(arg)
  ) {
    return buildBooleanExpression(arg);
  }

  if (
    isStringLiteralExpr(arg) ||
    isConditionalStringExpr(arg) ||
    isConcatStringExpr(arg) ||
    isFixedStringExpr(arg)
  ) {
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
    isBareScalarRefExpr(arg) ||
    isControllerScalarRefExpr(arg) ||
    isLocalScalarRefExpr(arg)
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

  return "";
};

function getSoundControllerBinding(name: string): string {
  return `soundController_${name}`;
}

function isBooleanControllerAccessExpr(expr: unknown): expr is {
  $type: BooleanExpr["$type"];
  controller: { $refText: string };
  access: Array<{ member: string }>;
} {
  return (
    isControllerBooleanRefExpr(expr) && resolveControllerAccess(expr.access).kind === "boolean"
  );
}

function isVec2EntityAccessExpr(expr: unknown): expr is {
  $type: Vec2Expr["$type"];
  entity: { $refText: string };
  access: Array<{ member: string }>;
} {
  return (
    isEntityAccessExpr(expr) &&
    expr.entity.ref !== undefined &&
    resolveEntityAccess(expr.entity.ref, expr.access).kind === "vec2"
  );
}

// function buildControllerAccess(expr: {
//   controller: { $refText: string };
//   access: unknown[];
// }): string {
//   return `${getSoundControllerBinding(expr.controller.$refText)}${buildAccessSuffix(expr.access)}`;
// }

function buildEntityAccess(expr: { entity: { $refText: string }; access: unknown[] }): string {
  return `${expr.entity.$refText}${buildAccessSuffix(expr.access)}`;
}

function buildScalarTargetAccess(target: string, access: unknown[]): string {
  return `${target}${buildAccessSuffix(access)}`;
}

function buildAccessSuffix(accesses: unknown[]): string {
  return accesses
    .filter(isAccess)
    .map((access) => {
      if (isCallAccess(access)) {
        return `.${access.member}()`;
      }
      return `.${access.member}`;
    })
    .join("");
}

function buildBuiltinScalar(name: string): string {
  switch (name) {
    case "dt":
      return "root.dt()";
    case "width":
      return "root.width()";
    case "height":
      return "root.height()";
    default:
      throw new Error(`Unknown builtin scalar: ${name}`);
  }
}

function getInvalidControllerAccessMessage(expr: {
  controller: { $refText: string };
  access: unknown[];
}): string {
  const resolution = resolveControllerAccess(
    expr.access as Parameters<typeof resolveControllerAccess>[0],
  );
  return getInvalidControllerAccessResolutionMessage(resolution);
}

function getInvalidControllerAccessResolutionMessage(
  resolution: ReturnType<typeof resolveControllerAccess>,
): string {
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Unsupported sound controller access kind: ${resolution.kind}`;
}

function getInvalidEntityAccessMessage(expr: {
  entity: { $refText: string; ref?: unknown };
  access: unknown[];
}): string {
  const entity = expr.entity.ref;
  if (!entity || typeof entity !== "object" || !("name" in entity)) {
    return `Could not resolve entity reference: ${expr.entity.$refText}`;
  }

  const resolution = resolveEntityAccess(
    entity as Parameters<typeof resolveEntityAccess>[0],
    expr.access as Parameters<typeof resolveEntityAccess>[1],
  );
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Unsupported entity access kind: ${resolution.kind}`;
}

function getInvalidBareScalarRefMessage(
  target: string,
  resolution: ReturnType<typeof resolveEntityAccess>,
): string {
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Scalar reference '${target}' resolved to unsupported kind: ${resolution.kind}`;
}

function escapeKaplayTextLiteral(value: string): string {
  return value.replace(/(?<!\\)\[/g, "\\[").replace(/(?<!\\)\]/g, "\\]");
}
