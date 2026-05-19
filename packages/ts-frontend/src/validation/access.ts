import { createDiagnostic } from "@/lib/diagnostics";
import { Expression, Identifier, Node, ts } from "ts-morph";
import { ValidationCtx } from "./shared";

export type FunctionScope = {
  parent?: FunctionScope;
  locals: Set<string>;
};

const ALLOWED_GLOBAL_IDENTIFIERS = new Set(["state"]);

export const createFunctionScope = (parent?: FunctionScope): FunctionScope => ({
  parent,
  locals: new Set<string>(),
});

export const declareFunctionScopeBinding = (scope: FunctionScope, name: string) => {
  scope.locals.add(name);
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

  for (const descendant of expression.getDescendants()) {
    if (Node.isIdentifier(descendant)) {
      validateIdentifierAccess(systemPath, descendant, scope, ctx);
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
    isKnownFunctionScopeBinding(scope, name)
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

const isKnownFunctionScopeBinding = (scope: FunctionScope, name: string): boolean => {
  if (scope.locals.has(name)) {
    return true;
  }

  if (!scope.parent) {
    return false;
  }

  return isKnownFunctionScopeBinding(scope.parent, name);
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
    return ctx.analysis.entityNames.has(expression.getText());
  }

  return false;
};

const isAssignmentTargetExpression = (expression: Expression): boolean => {
  const parent = expression.getParent();
  if (!parent || !Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  return Node.isBinaryExpression(parent) && parent.getLeft() === expression;
};
