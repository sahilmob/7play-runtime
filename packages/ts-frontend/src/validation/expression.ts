import { ROOT } from "@/lib/constants";
import { pushDiagnostic } from "@/lib/diagnostics";
import { FUNCTION_BODY_HELPER_SPECS } from "@/lib/builtins";
import { parseObservablePipeExpression } from "@/lib/observable-chain";
import { getPropertyAccessChain } from "@/lib/property-access";
import {
  BinaryExpression,
  CallExpression,
  ConditionalExpression,
  ElementAccessExpression,
  Expression,
  Node,
  PrefixUnaryExpression,
  PropertyAccessExpression,
  SyntaxKind,
  ts,
} from "ts-morph";
import { FunctionScope, getKnownFunctionScopeCategory } from "./access";
import { ValidationCtx } from "./shared";

export type ExpressionCategory =
  | "scalar"
  | "vector"
  | "boolean"
  | "string"
  | "structured"
  | "sound"
  | "soundController"
  | "prefab"
  | "entity"
  | "runtimeObject"
  | "entityRef"
  | "raycastHit"
  | "raycastHits"
  | "pipeOperator"
  | "world"
  | "unknown";

export type ExpressionCategoryResult = {
  category: ExpressionCategory;
};

export const inferExpressionCategory = (
  systemPath: string,
  expression: Expression,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  } = {},
): ExpressionCategoryResult => {
  if (Node.isStringLiteral(expression) || Node.isNoSubstitutionTemplateLiteral(expression)) {
    return { category: "string" };
  }

  if (isBooleanLiteralExpression(expression)) {
    return { category: "boolean" };
  }

  if (isScalarLiteralExpression(expression)) {
    return { category: "scalar" };
  }

  if (Node.isParenthesizedExpression(expression)) {
    return inferExpressionCategory(systemPath, expression.getExpression(), ctx, options);
  }

  if (Node.isAsExpression(expression)) {
    return inferExpressionCategory(systemPath, expression.getExpression(), ctx, options);
  }

  if (Node.isSatisfiesExpression(expression)) {
    return inferExpressionCategory(systemPath, expression.getExpression(), ctx, options);
  }

  if (Node.isNonNullExpression(expression)) {
    return inferExpressionCategory(systemPath, expression.getExpression(), ctx, options);
  }

  if (Node.isTemplateExpression(expression)) {
    return { category: "string" };
  }

  if (Node.isArrayLiteralExpression(expression) || Node.isObjectLiteralExpression(expression)) {
    return { category: "structured" };
  }

  if (Node.isConditionalExpression(expression)) {
    return inferConditionalExpressionCategory(systemPath, expression, ctx, options);
  }

  if (Node.isCallExpression(expression)) {
    const parsedObservablePipe = parseObservablePipeExpression(expression);
    if (parsedObservablePipe) {
      return inferExpressionCategory(systemPath, parsedObservablePipe.source, ctx, options);
    }
    return inferCallExpressionCategory(systemPath, expression, ctx, options);
  }

  if (Node.isElementAccessExpression(expression)) {
    if (isCollectionItemAccess(expression, ctx)) {
      return { category: "runtimeObject" };
    }
    const target = inferExpressionCategory(systemPath, expression.getExpression(), ctx, options);
    if (target.category === "raycastHits") {
      return { category: "raycastHit" };
    }
    return { category: "unknown" };
  }

  if (Node.isBinaryExpression(expression)) {
    return inferBinaryExpressionCategory(systemPath, expression, ctx, options);
  }

  if (Node.isPrefixUnaryExpression(expression)) {
    return inferPrefixUnaryExpressionCategory(systemPath, expression, ctx, options);
  }

  if (Node.isIdentifier(expression)) {
    const scopeCategory = options.scope
      ? getKnownFunctionScopeCategory(options.scope, expression.getText())
      : undefined;
    if (scopeCategory) {
      return { category: scopeCategory };
    }

    const name = expression.getText();
    if (name === "self") {
      return { category: "entity" };
    }
    if (name === "world") {
      return { category: "world" };
    }
    if (name === "dt") {
      return { category: "scalar" };
    }
    if (ctx.analysis.entitiesByName.has(name)) {
      return { category: "entity" };
    }

    if (ctx.analysis.prefabNames.has(name)) {
      return { category: "prefab" };
    }

    if (ctx.analysis.soundNames.has(name)) {
      return { category: "sound" };
    }

    return { category: "unknown" };
  }

  if (Node.isPropertyAccessExpression(expression)) {
    return inferPropertyAccessCategory(expression, ctx, options);
  }

  return { category: "unknown" };
};

export const validateExpectedExpressionCategory = (
  systemPath: string,
  label: string,
  expression: Expression,
  expected: ExpressionCategory,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  } = {},
) => {
  const inferred = inferExpressionCategory(systemPath, expression, ctx, options);
  if (expected === "vector" && inferred.category === "structured") {
    return;
  }
  if (inferred.category !== "unknown" && inferred.category !== expected) {
    pushDiagnostic(ctx, expression, `${systemPath}.${label} must be a ${expected} expression.`);
  }
};

const inferCallExpressionCategory = (
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  _options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  },
): ExpressionCategoryResult => {
  const callee = expression.getExpression();
  if (!Node.isIdentifier(callee)) {
    return { category: "unknown" };
  }

  const helperName = callee.getText();
  if (helperName === "vec2" || helperName === "vec3") {
    const expectedArgCount = helperName === "vec3" ? 3 : 2;
    if (expression.getArguments().length !== expectedArgCount) {
      pushDiagnostic(
        ctx,
        expression,
        `${systemPath}.${helperName} must receive exactly ${expectedArgCount} arguments.`,
      );
    }

    return { category: "vector" };
  }

  if (helperName === "soundController") {
    return { category: "soundController" };
  }

  if (helperName === "raycast") {
    return { category: "raycastHits" };
  }

  if (
    helperName === "take" ||
    helperName === "delay" ||
    helperName === "tap" ||
    helperName === "concatMap" ||
    helperName === "shareLatest" ||
    helperName === "debounceTime" ||
    helperName === "distinctUntilChanged" ||
    helperName === "filter" ||
    helperName === "map"
  ) {
    return { category: "pipeOperator" };
  }

  if (helperName === "combineLatest") {
    return { category: "structured" };
  }

  const helperSpec = FUNCTION_BODY_HELPER_SPECS[
    helperName as keyof typeof FUNCTION_BODY_HELPER_SPECS
  ] as
    | {
        returnCategory?: ExpressionCategory;
      }
    | undefined;
  if (helperSpec?.returnCategory) {
    return { category: helperSpec.returnCategory };
  }

  return { category: "unknown" };
};

const inferBinaryExpressionCategory = (
  systemPath: string,
  expression: BinaryExpression,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  },
): ExpressionCategoryResult => {
  const operator = expression.getOperatorToken().getKind();
  if (
    operator === SyntaxKind.EqualsEqualsToken ||
    operator === SyntaxKind.EqualsEqualsEqualsToken ||
    operator === SyntaxKind.ExclamationEqualsToken ||
    operator === SyntaxKind.ExclamationEqualsEqualsToken ||
    operator === SyntaxKind.GreaterThanToken ||
    operator === SyntaxKind.GreaterThanEqualsToken ||
    operator === SyntaxKind.LessThanToken ||
    operator === SyntaxKind.LessThanEqualsToken
  ) {
    return { category: "boolean" };
  }

  if (operator === SyntaxKind.AmpersandAmpersandToken || operator === SyntaxKind.BarBarToken) {
    const left = inferExpressionCategory(systemPath, expression.getLeft(), ctx, options);
    const right = inferExpressionCategory(systemPath, expression.getRight(), ctx, options);
    if (left.category === "boolean" && right.category === "boolean") {
      return { category: "boolean" };
    }
    return { category: "unknown" };
  }

  if (operator === SyntaxKind.QuestionQuestionToken) {
    const left = inferExpressionCategory(systemPath, expression.getLeft(), ctx, options);
    const right = inferExpressionCategory(systemPath, expression.getRight(), ctx, options);
    if (left.category !== "unknown" && left.category === right.category) {
      return { category: left.category };
    }
    return { category: "unknown" };
  }

  if (operator === SyntaxKind.PlusToken) {
    const left = inferExpressionCategory(systemPath, expression.getLeft(), ctx, options);
    const right = inferExpressionCategory(systemPath, expression.getRight(), ctx, options);
    if (left.category === "string" || right.category === "string") {
      return { category: "string" };
    }
    if (left.category === "scalar" && right.category === "scalar") {
      return { category: "scalar" };
    }
    return { category: "unknown" };
  }

  if (
    operator !== SyntaxKind.MinusToken &&
    operator !== SyntaxKind.AsteriskToken &&
    operator !== SyntaxKind.SlashToken &&
    operator !== SyntaxKind.PercentToken
  ) {
    return { category: "unknown" };
  }

  const left = inferExpressionCategory(systemPath, expression.getLeft(), ctx, options);
  const right = inferExpressionCategory(systemPath, expression.getRight(), ctx, options);
  if (left.category === "scalar" && right.category === "scalar") {
    return { category: "scalar" };
  }

  return { category: "unknown" };
};

const inferConditionalExpressionCategory = (
  systemPath: string,
  expression: ConditionalExpression,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  },
): ExpressionCategoryResult => {
  const whenTrue = inferExpressionCategory(systemPath, expression.getWhenTrue(), ctx, options);
  const whenFalse = inferExpressionCategory(systemPath, expression.getWhenFalse(), ctx, options);
  if (whenTrue.category !== "unknown" && whenTrue.category === whenFalse.category) {
    return { category: whenTrue.category };
  }

  return { category: "unknown" };
};

const inferPrefixUnaryExpressionCategory = (
  systemPath: string,
  expression: PrefixUnaryExpression,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  },
): ExpressionCategoryResult => {
  if (expression.getOperatorToken() === SyntaxKind.ExclamationToken) {
    return { category: "boolean" };
  }

  if (expression.getOperatorToken() === SyntaxKind.MinusToken) {
    if (Node.isNumericLiteral(expression.getOperand())) {
      return { category: "scalar" };
    }

    return inferExpressionCategory(systemPath, expression.getOperand(), ctx, options).category ===
      "scalar"
      ? { category: "scalar" }
      : { category: "unknown" };
  }

  return { category: "unknown" };
};

const isBooleanLiteralExpression = (expression: Expression): boolean =>
  expression.getKind() === ts.SyntaxKind.TrueKeyword ||
  expression.getKind() === ts.SyntaxKind.FalseKeyword;

const isScalarLiteralExpression = (expression: Expression): boolean => {
  if (Node.isNumericLiteral(expression)) {
    return true;
  }

  if (!Node.isPrefixUnaryExpression(expression)) {
    return false;
  }

  return isNegativeNumericLiteral(expression);
};

const isNegativeNumericLiteral = (expression: PrefixUnaryExpression): boolean =>
  expression.getOperatorToken() === ts.SyntaxKind.MinusToken &&
  Node.isNumericLiteral(expression.getOperand());

const inferPropertyAccessCategory = (
  expression: PropertyAccessExpression,
  ctx: ValidationCtx,
  options: {
    scope?: FunctionScope;
    currentEntityName?: string;
  } = {},
): ExpressionCategoryResult => {
  const currentEntityName = options.currentEntityName ?? ROOT;
  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return { category: "unknown" };
  }

  if (chain[0] === "state") {
    return { category: "unknown" };
  }

  if (chain[0] === "prefabs" && chain[1] && ctx.analysis.prefabNames.has(chain[1])) {
    return { category: "prefab" };
  }

  if (chain[0] === "self" && chain[1] === "state") {
    const stateKey = chain[2];
    if (!stateKey) {
      return { category: "unknown" };
    }

    const entityInfo = ctx.analysis.entitiesByName.get(currentEntityName);
    return { category: entityInfo?.stateFields.get(stateKey) ?? "unknown" };
  }

  if (chain[0] === "self" && chain[1] === "parent" && chain.length === 2) {
    return { category: "runtimeObject" };
  }

  if (chain[0] === "self" && chain[1] === "parent" && chain[2] === "state") {
    const parentName = ctx.analysis.entitiesByName.get(currentEntityName)?.parentName;
    const stateKey = chain[3];
    if (!parentName || !stateKey) {
      return { category: "unknown" };
    }

    const entityInfo = ctx.analysis.entitiesByName.get(parentName);
    return { category: entityInfo?.stateFields.get(stateKey) ?? "unknown" };
  }

  if (chain[0] === "self" && chain[1] === "fsm" && chain[2] === "context") {
    const stateKey = chain[3];
    if (!stateKey) {
      return { category: "unknown" };
    }

    const entityInfo = ctx.analysis.entitiesByName.get(currentEntityName);
    return { category: entityInfo?.fsmContextFields.get(stateKey) ?? "unknown" };
  }

  if (
    chain[0] === "self" &&
    chain[1] === "parent" &&
    chain[2] === "fsm" &&
    chain[3] === "context"
  ) {
    const parentName = ctx.analysis.entitiesByName.get(currentEntityName)?.parentName;
    const stateKey = chain[4];
    if (!parentName || !stateKey) {
      return { category: "unknown" };
    }

    const entityInfo = ctx.analysis.entitiesByName.get(parentName);
    return { category: entityInfo?.fsmContextFields.get(stateKey) ?? "unknown" };
  }

  if (chain[0] === "self" && chain[1] === "parent" && chain[2] === "components") {
    const parentName = ctx.analysis.entitiesByName.get(currentEntityName)?.parentName;
    const componentName = chain[3];
    const fieldKey = chain[4];
    if (!parentName || !componentName || !fieldKey) {
      return { category: "unknown" };
    }

    const entityInfo = ctx.analysis.entitiesByName.get(parentName);
    return { category: entityInfo?.componentFields.get(componentName)?.get(fieldKey) ?? "unknown" };
  }

  if (chain[0] === "world" && chain[2] === "state") {
    const entityInfo = ctx.analysis.entitiesByName.get(chain[1]);
    const stateKey = chain[3];
    if (!entityInfo || !stateKey) {
      return { category: "unknown" };
    }

    return { category: entityInfo.stateFields.get(stateKey) ?? "unknown" };
  }

  if (chain[0] === "world" && chain[2] === "fsm" && chain[3] === "context") {
    const entityInfo = ctx.analysis.entitiesByName.get(chain[1]);
    const stateKey = chain[4];
    if (!entityInfo || !stateKey) {
      return { category: "unknown" };
    }

    return { category: entityInfo.fsmContextFields.get(stateKey) ?? "unknown" };
  }

  const collectionAccess = getCollectionStateAccess(expression, ctx, {
    scope: options.scope,
  });
  if (collectionAccess) {
    return { category: collectionAccess.category ?? "unknown" };
  }

  const target = inferExpressionCategory("", expression.getExpression(), ctx, {
    scope: options.scope,
    currentEntityName,
  });
  if (target.category === "raycastHit") {
    switch (expression.getName()) {
      case "target":
        return { category: "entityRef" };
      case "distance":
      case "itemIndex":
        return { category: "scalar" };
      case "point":
        return { category: "vector" };
      case "key":
      case "template":
        return { category: "string" };
      default:
        return { category: "unknown" };
    }
  }
  if (target.category === "runtimeObject") {
    switch (expression.getName()) {
      case "entity":
        return { category: "entityRef" };
      case "state":
        return { category: "structured" };
      default:
        return { category: "unknown" };
    }
  }
  if (target.category === "structured") {
    return { category: "unknown" };
  }

  if (chain[0] === "world" && chain.length === 2 && ctx.analysis.entitiesByName.has(chain[1]!)) {
    return { category: "runtimeObject" };
  }

  if (chain[0] === "world" && chain.length === 2 && ctx.analysis.collectionNames.has(chain[1]!)) {
    return { category: "structured" };
  }

  return { category: "unknown" };
};

function isCollectionItemAccess(expression: ElementAccessExpression, ctx: ValidationCtx): boolean {
  const target = expression.getExpression();
  if (!Node.isPropertyAccessExpression(target)) {
    return false;
  }
  const chain = getPropertyAccessChain(target);
  return (
    !!chain &&
    chain[0] === "world" &&
    chain.length === 2 &&
    ctx.analysis.collectionNames.has(chain[1]!)
  );
}

function getCollectionStateAccess(
  expression: PropertyAccessExpression,
  ctx: ValidationCtx,
  options?: {
    scope?: FunctionScope;
  },
): { category?: ExpressionCategory } | null {
  if (expression.getName() === "state" || expression.getName() === "context") {
    return null;
  }

  const storeAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(storeAccess)) {
    return null;
  }
  const fsmTarget =
    storeAccess.getName() === "context" &&
    Node.isPropertyAccessExpression(storeAccess.getExpression())
      ? (storeAccess.getExpression() as PropertyAccessExpression)
      : null;
  const isFsmContext = fsmTarget?.getNameNode().getText() === "fsm";
  if (!isFsmContext && storeAccess.getName() !== "state") {
    return null;
  }

  const itemTarget = isFsmContext
    ? (storeAccess.getExpression() as PropertyAccessExpression).getExpression()
    : storeAccess.getExpression();
  if (Node.isIdentifier(itemTarget)) {
    const category = options?.scope
      ? getKnownFunctionScopeCategory(options.scope, itemTarget.getText())
      : undefined;
    if (category === "runtimeObject") {
      return { category: undefined };
    }
  }

  if (!Node.isElementAccessExpression(itemTarget) || !isCollectionItemAccess(itemTarget, ctx)) {
    return null;
  }
  const target = itemTarget.getExpression();
  if (!Node.isPropertyAccessExpression(target)) {
    return null;
  }
  const chain = getPropertyAccessChain(target);
  if (!chain) {
    return null;
  }
  const collection = ctx.analysis.collectionsByName.get(chain[1]!);
  return {
    category: isFsmContext
      ? collection?.itemFsmContextFields.get(expression.getName())
      : collection?.itemStateFields.get(expression.getName()),
  };
}
