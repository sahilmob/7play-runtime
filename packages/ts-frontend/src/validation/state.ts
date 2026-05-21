import { ROOT } from "@/lib/constants";
import { createDiagnostic } from "@/lib/diagnostics";
import { Expression, Node, PropertyAccessExpression, ts } from "ts-morph";
import { reportDuplicatePropertyAssignments, ValidationCtx } from "./shared";

export const validateStateObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.state must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.state`, ctx);

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.state must use plain object properties only.`,
        ),
      );
      continue;
    }

    const stateKey = property.getName();
    const stateValue = property.getInitializer();
    if (!stateValue || !isAllowedStateValue(stateValue)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          stateValue ?? property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.state.${stateKey} must be a string, number, or boolean literal.`,
        ),
      );
    }
  }
};

const isAllowedStateValue = (node: Expression): boolean => {
  if (
    Node.isStringLiteral(node) ||
    Node.isNumericLiteral(node) ||
    node.getKind() === ts.SyntaxKind.TrueKeyword ||
    node.getKind() === ts.SyntaxKind.FalseKeyword
  ) {
    return true;
  }

  if (
    Node.isPrefixUnaryExpression(node) &&
    node.getOperatorToken() === ts.SyntaxKind.MinusToken &&
    Node.isNumericLiteral(node.getOperand())
  ) {
    return true;
  }

  return false;
};

export const isAllowedStateMutationTarget = (expression: Expression): boolean => {
  if (Node.isIdentifier(expression)) {
    return expression.getText() === "state";
  }

  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  return isStateRoot(expression.getExpression());
};

export type StateMutationTargetInfo = {
  entityName: string;
  stateKey?: string;
};

export const getStateMutationTargetInfo = (
  expression: Expression,
  currentEntityName = ROOT,
): StateMutationTargetInfo | null => {
  if (Node.isIdentifier(expression)) {
    return expression.getText() === "state" ? { entityName: currentEntityName } : null;
  }

  if (!Node.isPropertyAccessExpression(expression)) {
    return null;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return null;
  }

  if (chain[0] === "state") {
    return {
      entityName: currentEntityName,
      stateKey: chain[1],
    };
  }

  if (chain[1] === "state") {
    return {
      entityName: chain[0],
      stateKey: chain[2],
    };
  }

  return null;
};

const isStateRoot = (
  expression: Expression,
): expression is import("ts-morph").Identifier | PropertyAccessExpression => {
  if (Node.isIdentifier(expression)) {
    return expression.getText() === "state";
  }

  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  if (expression.getName() === "state") {
    return true;
  }

  return isStateRoot(expression.getExpression());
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
