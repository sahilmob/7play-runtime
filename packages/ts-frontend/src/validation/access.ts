import { pushDiagnostic } from "@/lib/diagnostics";
import {
  isInsideImplicitPipeCaptureOperator,
  isInsideNestedFunction,
  PIPE_CAPTURE_IDENTIFIER,
} from "@/lib/pipe-capture";
import { getPropertyAccessChain } from "@/lib/property-access";
import { Expression, Identifier, Node, PropertyAccessExpression } from "ts-morph";
import type { ExpressionCategory } from "./expression";
import { ValidationCtx } from "./shared";
import { ALLOWED_GLOBAL_IDENTIFIERS } from "@/lib/constants";

export type FunctionScope = {
  parent?: FunctionScope;
  locals: Map<string, ExpressionCategory>;
};

export const createFunctionScope = (parent?: FunctionScope): FunctionScope => ({
  parent,
  locals: new Map<string, ExpressionCategory>(),
});

export const declareFunctionScopeBinding = (
  scope: FunctionScope,
  name: string,
  category: ExpressionCategory = "unknown",
) => {
  scope.locals.set(name, category);
};

export const validateExpressionAccess = (
  systemPath: string,
  expression: Expression,
  scope: FunctionScope,
  ctx: ValidationCtx,
) => {
  if (Node.isIdentifier(expression)) {
    validateIdentifierAccess(systemPath, expression, scope, ctx);
  }

  if (Node.isPropertyAccessExpression(expression)) {
    validatePropertyAccessSemantics(systemPath, expression, scope, ctx);
  }

  for (const descendant of expression.getDescendants()) {
    if (isInsideNestedFunction(descendant, expression)) {
      continue;
    }
    if (isInsideImplicitPipeCaptureOperator(descendant, expression)) {
      continue;
    }
    if (Node.isIdentifier(descendant)) {
      validateIdentifierAccess(systemPath, descendant, scope, ctx);
      continue;
    }

    if (Node.isPropertyAccessExpression(descendant)) {
      validatePropertyAccessSemantics(systemPath, descendant, scope, ctx);
    }
  }
};

const validateIdentifierAccess = (
  systemPath: string,
  identifier: Identifier,
  scope: FunctionScope,
  ctx: ValidationCtx,
) => {
  if (shouldSkipIdentifierValidation(identifier)) {
    return;
  }

  const name = identifier.getText();
  if (PIPE_CAPTURE_IDENTIFIER.test(name)) {
    return;
  }

  if (
    ALLOWED_GLOBAL_IDENTIFIERS.has(name) ||
    name === "prefabs" ||
    ctx.analysis.entityNames.has(name) ||
    ctx.analysis.collectionNames.has(name) ||
    ctx.analysis.prefabNames.has(name) ||
    ctx.analysis.soundNames.has(name) ||
    getKnownFunctionScopeCategory(scope, name) !== undefined
  ) {
    return;
  }

  pushDiagnostic(
    ctx,
    identifier,

    `${systemPath} uses unsupported identifier "${name}".`,
  );
};

export const getKnownFunctionScopeCategory = (
  scope: FunctionScope,
  name: string,
): ExpressionCategory | undefined => {
  const category = scope.locals.get(name);
  if (category !== undefined) {
    return category;
  }

  if (!scope.parent) {
    return undefined;
  }

  return getKnownFunctionScopeCategory(scope.parent, name);
};

const shouldSkipIdentifierValidation = (identifier: Identifier): boolean => {
  const parent = identifier.getParent();
  if (!parent) {
    return false;
  }

  if (Node.isVariableDeclaration(parent) && parent.getNameNode() === identifier) {
    return true;
  }

  if (Node.isPropertyAccessExpression(parent) && parent.getNameNode() === identifier) {
    return true;
  }

  if (Node.isPropertyAssignment(parent) && parent.getNameNode() === identifier) {
    return true;
  }

  if (Node.isShorthandPropertyAssignment(parent)) {
    return true;
  }

  if (Node.isCallExpression(parent) && parent.getExpression() === identifier) {
    return true;
  }

  if (Node.isPropertyAccessExpression(parent) && isAssignmentTargetExpression(parent)) {
    return true;
  }

  if (Node.isBinaryExpression(parent) && parent.getLeft() === identifier) {
    return true;
  }

  return false;
};

export const isKnownEntityReference = (expression: Expression, ctx: ValidationCtx): boolean => {
  if (Node.isIdentifier(expression)) {
    return ctx.analysis.entitiesByName.has(expression.getText());
  }

  if (Node.isElementAccessExpression(expression)) {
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

  if (Node.isPropertyAccessExpression(expression)) {
    const chain = getPropertyAccessChain(expression);
    if (chain?.[0] === "self" && chain[1] === "parent" && chain.length === 2) {
      return true;
    }
    return (
      !!chain &&
      chain[0] === "world" &&
      chain.length === 2 &&
      ctx.analysis.entitiesByName.has(chain[1]!)
    );
  }

  return false;
};

const validatePropertyAccessSemantics = (
  systemPath: string,
  expression: PropertyAccessExpression,
  scope: FunctionScope,
  ctx: ValidationCtx,
) => {
  const parent = expression.getParent();
  if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === expression) {
    return;
  }

  if (isAssignmentTargetExpression(expression)) {
    return;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return;
  }

  const [rootName, ...segments] = chain;
  if (!rootName) {
    return;
  }

  if (rootName === "prefabs") {
    return;
  }

  const rootCategory = getKnownFunctionScopeCategory(scope, rootName);
  if (rootCategory === "world") {
    if (segments.length === 1) {
      return;
    }

    if (
      segments.length >= 2 &&
      ctx.analysis.entitiesByName.has(segments[0]!) &&
      (segments[1] === "state" ||
        segments[1] === "components" ||
        (segments[1] === "fsm" && segments[2] === "context"))
    ) {
      return;
    }

    if (segments.length === 1 && ctx.analysis.collectionNames.has(segments[0]!)) {
      return;
    }

    pushDiagnostic(
      ctx,
      expression,
      `${systemPath} can only access world entity bindings through "world.<entity>.state", "world.<entity>.components", or "world.<entity>.fsm.context".`,
    );
    return;
  }

  if (rootCategory === "entity") {
    if (segments[0] === "parent") {
      if (segments.length === 1) {
        return;
      }
      if (
        segments[1] === "state" ||
        segments[1] === "components" ||
        (segments[1] === "fsm" && segments[2] === "context")
      ) {
        return;
      }

      pushDiagnostic(
        ctx,
        expression,
        `${systemPath} can only access self.parent through "self.parent.state", "self.parent.components", or "self.parent.fsm.context".`,
      );
      return;
    }

    if (
      segments[0] === "state" ||
      segments[0] === "components" ||
      (segments[0] === "fsm" && segments[1] === "context")
    ) {
      return;
    }

    pushDiagnostic(
      ctx,
      expression,
      `${systemPath} can only access self through "self.state", "self.components", "self.fsm.context", or "self.parent".`,
    );
    return;
  }

  if (rootCategory === "runtimeObject") {
    if (
      segments[0] === "state" ||
      segments[0] === "components" ||
      (segments[0] === "fsm" && segments[1] === "context")
    ) {
      return;
    }

    pushDiagnostic(
      ctx,
      expression,
      `${systemPath} can only access runtime object bindings through ".state", ".components", or ".fsm.context".`,
    );
    return;
  }

  if (rootCategory === "entityRef") {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath} cannot access maybe-absent entity bindings directly.`,
    );
    return;
  }

  if (rootCategory === "structured") {
    return;
  }

  if (!ctx.analysis.entitiesByName.has(rootName)) {
    return;
  }

  if (
    segments[0] !== "state" &&
    segments[0] !== "components" &&
    !(segments[0] === "fsm" && segments[1] === "context")
  ) {
    pushDiagnostic(
      ctx,
      expression,

      `${systemPath} can only access entity bindings through ".state", ".components", or ".fsm.context".`,
    );
  }
};

const isAssignmentTargetExpression = (expression: Expression): boolean => {
  const parent = expression.getParent();
  if (!parent || !Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  return Node.isBinaryExpression(parent) && parent.getLeft() === expression;
};
