import {
  BindingRefInput,
  BooleanExprInput,
  CallArgInput,
  ScalarExprInput,
  StringExprInput,
  Vec2ExprInput,
} from "@7play/types/schema/types";
import {
  BooleanNotExpr,
  BooleanScalarComparisonExpr,
  BuildExpressionKind,
  ExpressionBuildContext,
  ExpressionInputByKind,
  ExpressionOutputByKind,
  ExprWithType,
  ScalarBinaryExpr,
  ScaleVec2Expr,
  StringConcatExpr,
  StringFixedExpr,
  StringIfExpr,
  SystemArg,
  UnitVec2Expr,
  ValueCallExpr,
} from "@/types";
import {
  buildBindingAccessExpression,
  getEntityBindingKey,
  getEventBindingKey,
  getSoundControllerBindingKey,
} from "@7play/types/schema/binding-ref";

const isExprType = <T extends string>(value: unknown, type: T): value is ExprWithType<T> => {
  return typeof value === "object" && value !== null && "type" in value && value.type === type;
};

const isBindingRef = (value: unknown): value is BindingRefInput => {
  return (
    typeof value === "object" && value !== null && "type" in value && value.type === "binding-ref"
  );
};

const isCallSegment = (value: unknown): value is { type: "call"; name: string } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "call" &&
    "name" in value
  );
};

const isVec2Literal = (value: unknown): value is { x: number; y: number } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    "y" in value &&
    !("type" in value)
  );
};

const isScalarBinaryExpr = (value: unknown): value is ScalarBinaryExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    "left" in value &&
    "right" in value &&
    (value.type === "add" || value.type === "sub" || value.type === "mul" || value.type === "div")
  );
};

const isStringConcatExpr = (value: unknown): value is StringConcatExpr => {
  return (
    typeof value === "object" && value !== null && "parts" in value && isExprType(value, "concat")
  );
};

const isStringIfExpr = (value: unknown): value is StringIfExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "condition" in value &&
    "then" in value &&
    "else" in value &&
    isExprType(value, "if")
  );
};

const isStringFixedExpr = (value: unknown): value is StringFixedExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    "digits" in value &&
    isExprType(value, "fixed")
  );
};

const isBooleanNotExpr = (value: unknown): value is BooleanNotExpr => {
  return (
    typeof value === "object" && value !== null && "value" in value && isExprType(value, "not")
  );
};

const isBooleanScalarComparisonExpr = (value: unknown): value is BooleanScalarComparisonExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "left" in value &&
    "right" in value &&
    "type" in value &&
    (value.type === "eq" ||
      value.type === "ne" ||
      value.type === "gt" ||
      value.type === "gte" ||
      value.type === "lt" ||
      value.type === "lte")
  );
};

const isValueCallExpr = (value: unknown): value is ValueCallExpr => {
  return (
    typeof value === "object" && value !== null && "target" in value && isExprType(value, "call")
  );
};

const isCenterExpr = (value: unknown): value is ExprWithType<"center"> => {
  return isExprType(value, "center");
};

const isUnitVec2Expr = (value: unknown): value is UnitVec2Expr => {
  return (
    typeof value === "object" && value !== null && "value" in value && isExprType(value, "unit")
  );
};

const isScaleVec2Expr = (value: unknown): value is ScaleVec2Expr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    "by" in value &&
    isExprType(value, "scale")
  );
};

export const buildBindingRefExpression = (
  arg: BindingRefInput,
  context: ExpressionBuildContext,
) => {
  const binding =
    "entityId" in arg
      ? context.bindings.get(getEntityBindingKey(arg.entityId))
      : "soundControllerId" in arg
        ? context.bindings.get(getSoundControllerBindingKey(arg.soundControllerId))
        : "localId" in arg
          ? context.localBindings?.get(arg.localId)
          : context.bindings.get(getEventBindingKey(arg.eventId));

  if (!binding) {
    throw new Error("Unknown binding reference");
  }

  return "path" in arg
    ? buildBindingAccessExpression(binding, arg.path)
    : buildBindingAccessExpression(binding);
};

export const buildBindingInvocationExpression = (
  arg: BindingRefInput,
  args: CallArgInput[],
  context: ExpressionBuildContext,
) => {
  if (!("path" in arg) || !arg.path || arg.path.length === 0) {
    throw new Error("Call target must include a callable path");
  }

  const lastSegment = arg.path[arg.path.length - 1];
  if (!isCallSegment(lastSegment)) {
    throw new Error("Call target path must end with a call segment");
  }

  const methodPath = arg.path.slice(0, -1);
  const binding =
    "entityId" in arg
      ? context.bindings.get(getEntityBindingKey(arg.entityId))
      : "soundControllerId" in arg
        ? context.bindings.get(getSoundControllerBindingKey(arg.soundControllerId))
        : "localId" in arg
          ? context.localBindings?.get(arg.localId)
          : context.bindings.get(getEventBindingKey(arg.eventId));

  if (!binding) {
    throw new Error("Unknown binding reference");
  }

  const targetExpression =
    methodPath.length > 0 ? buildBindingAccessExpression(binding, methodPath) : binding;
  const argExpressions = args.map((value) => buildExpression("value", value, context));

  return `${targetExpression}.${lastSegment.name}(${argExpressions.join(", ")})`;
};

export const buildExpression = <K extends BuildExpressionKind>(
  kind: K,
  expr: ExpressionInputByKind[K],
  context: ExpressionBuildContext,
): ExpressionOutputByKind[K] => {
  switch (kind) {
    case "boolean":
      return buildBooleanExpression(
        expr as ExpressionInputByKind["boolean"],
        context,
      ) as ExpressionOutputByKind[K];
    case "scalar":
      return buildScalarExpression(
        expr as ExpressionInputByKind["scalar"],
        context,
      ) as ExpressionOutputByKind[K];
    case "string":
      return buildStringExpression(
        expr as ExpressionInputByKind["string"],
        context,
      ) as ExpressionOutputByKind[K];
    case "vec2":
      return buildVec2Expression(
        expr as ExpressionInputByKind["vec2"],
        context,
      ) as ExpressionOutputByKind[K];
    case "value":
      return buildValueExpression(
        expr as ExpressionInputByKind["value"],
        context,
      ) as ExpressionOutputByKind[K];
  }
};

const buildBooleanExpression = (
  expr: BooleanExprInput,
  context: ExpressionBuildContext,
): string => {
  if (typeof expr === "boolean") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context);
  }

  if (isExprType(expr, "is-key-down")) {
    return `${context.rootBinding}.isKeyDown(${JSON.stringify(expr.key)})`;
  }

  if (isBooleanNotExpr(expr)) {
    return `(!${buildExpression("boolean", expr.value, context)})`;
  }

  if (isBooleanScalarComparisonExpr(expr)) {
    const left = buildExpression("scalar", expr.left, context);
    const right = buildExpression("scalar", expr.right, context);
    const operator =
      expr.type === "eq"
        ? "==="
        : expr.type === "ne"
          ? "!=="
          : expr.type === "gt"
            ? ">"
            : expr.type === "gte"
              ? ">="
              : expr.type === "lt"
                ? "<"
                : "<=";

    return `(${left} ${operator} ${right})`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(expr.target, expr.args ?? [], context);
  }

  throw new Error("Unsupported boolean expression");
};

const buildScalarExpression = (expr: ScalarExprInput, context: ExpressionBuildContext): string => {
  if (typeof expr === "number") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context);
  }

  if (isExprType(expr, "dt")) {
    return `${context.rootBinding}.dt()`;
  }

  if (isExprType(expr, "width")) {
    return `${context.rootBinding}.width()`;
  }

  if (isExprType(expr, "height")) {
    return `${context.rootBinding}.height()`;
  }

  if (isScalarBinaryExpr(expr)) {
    switch (expr.type) {
      case "add":
        return `(${buildExpression("scalar", expr.left, context)} + ${buildExpression("scalar", expr.right, context)})`;
      case "sub":
        return `(${buildExpression("scalar", expr.left, context)} - ${buildExpression("scalar", expr.right, context)})`;
      case "mul":
        return `(${buildExpression("scalar", expr.left, context)} * ${buildExpression("scalar", expr.right, context)})`;
      case "div":
        return `(${buildExpression("scalar", expr.left, context)} / ${buildExpression("scalar", expr.right, context)})`;
    }
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(expr.target, expr.args ?? [], context);
  }

  throw new Error("Unsupported scalar expression");
};

const buildStringExpression = (expr: StringExprInput, context: ExpressionBuildContext): string => {
  if (typeof expr === "string") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context);
  }

  if (isStringConcatExpr(expr)) {
    return expr.parts.map((part) => buildExpression("string", part, context)).join(" + ");
  }

  if (isStringIfExpr(expr)) {
    return `(${buildExpression("boolean", expr.condition, context)} ? ${buildExpression("string", expr.then, context)} : ${buildExpression("string", expr.else, context)})`;
  }

  if (isStringFixedExpr(expr)) {
    return `${buildExpression("scalar", expr.value, context)}.toFixed(${expr.digits})`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(expr.target, expr.args ?? [], context);
  }

  throw new Error("Unsupported string expression");
};

const buildVec2Expression = (expr: Vec2ExprInput, context: ExpressionBuildContext): string => {
  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr as BindingRefInput, context);
  }

  if (isVec2Literal(expr)) {
    return `${context.rootBinding}.vec2(${expr.x}, ${expr.y})`;
  }

  if (isExprType(expr, "vec2")) {
    return `${context.rootBinding}.vec2(${buildExpression("scalar", expr.x as ScalarExprInput, context)}, ${buildExpression("scalar", expr.y as ScalarExprInput, context)})`;
  }

  if (isCenterExpr(expr)) {
    return `${context.rootBinding}.center()`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(expr.target, expr.args ?? [], context);
  }

  if (isUnitVec2Expr(expr)) {
    return `${buildExpression("vec2", expr.value, context)}.unit()`;
  }

  if (isScaleVec2Expr(expr)) {
    return `${buildExpression("vec2", expr.value, context)}.scale(${buildExpression("scalar", expr.by as ScalarExprInput, context)})`;
  }

  throw new Error("Unsupported vec2 expression");
};

const buildValueExpression = (arg: SystemArg, context: ExpressionBuildContext) => {
  if (
    typeof arg === "string" ||
    isStringConcatExpr(arg) ||
    isStringIfExpr(arg) ||
    isStringFixedExpr(arg)
  ) {
    return buildExpression("string", arg as StringExprInput, context);
  }

  if (typeof arg === "boolean" || isBooleanNotExpr(arg)) {
    return buildExpression("boolean", arg as BooleanExprInput, context);
  }

  if (
    typeof arg === "number" ||
    isBindingRef(arg) ||
    isExprType(arg, "dt") ||
    isExprType(arg, "width") ||
    isExprType(arg, "height") ||
    isScalarBinaryExpr(arg) ||
    isValueCallExpr(arg)
  ) {
    return buildExpression("scalar", arg as ScalarExprInput, context);
  }

  return buildExpression("vec2", arg as Vec2ExprInput, context);
};
