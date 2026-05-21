import { createDiagnostic } from "@/lib/diagnostics";
import { Expression, Identifier, Node, PropertyAccessExpression, ts } from "ts-morph";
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
  if (
    ALLOWED_GLOBAL_IDENTIFIERS.has(name) ||
    ctx.analysis.entityNames.has(name) ||
    ctx.analysis.prefabNames.has(name) ||
    ctx.analysis.soundNames.has(name) ||
    getKnownFunctionScopeCategory(scope, name) !== undefined
  ) {
    return;
  }

  ctx.diagnostics.push(
    createDiagnostic(
      ctx.sourceFile,
      identifier,
      ts.DiagnosticCategory.Error,
      1000,
      `${systemPath} uses unsupported identifier "${name}".`,
    ),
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

  return false;
};

const validatePropertyAccessSemantics = (
  systemPath: string,
  expression: PropertyAccessExpression,
  scope: FunctionScope,
  ctx: ValidationCtx,
) => {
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

  if (getKnownFunctionScopeCategory(scope, rootName) !== undefined || rootName === "state") {
    return;
  }

  if (!ctx.analysis.entitiesByName.has(rootName)) {
    return;
  }

  if (segments[0] !== "state") {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        expression,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} can only access entity bindings through ".state".`,
      ),
    );
  }
};

const getPropertyAccessChain = (expression: PropertyAccessExpression): string[] | null => {
  const segments: string[] = [expression.getName()];
  let current = expression.getExpression();

  while (Node.isPropertyAccessExpression(current)) {
    segments.unshift(current.getName());
    current = current.getExpression();
  }

  if (!Node.isIdentifier(current)) {
    return null;
  }

  segments.unshift(current.getText());
  return segments;
};

const isAssignmentTargetExpression = (expression: Expression): boolean => {
  const parent = expression.getParent();
  if (!parent || !Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  return Node.isBinaryExpression(parent) && parent.getLeft() === expression;
};
