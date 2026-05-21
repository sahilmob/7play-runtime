import { ALLOWED_FUNCTION_BODY_CALLS } from "@/lib/builtins";
import type { SemanticEvent, SemanticSystem } from "@/semantic-model";
import {
  BinaryExpression,
  CallExpression,
  type Expression,
  Node,
  type PropertyAccessExpression,
  SyntaxKind,
} from "ts-morph";

import type {
  RuntimeFunctionLike,
  RuntimeHelperCallOperation,
  RuntimeHelperName,
  RuntimeOperation,
  RuntimeStateAssignmentOperation,
} from "./types";

const NON_RUNTIME_HELPERS = new Set(["vec2", "vec3"]);
const ASSIGNMENT_OPERATORS = new Set<SyntaxKind>([
  SyntaxKind.EqualsToken,
  SyntaxKind.PlusEqualsToken,
  SyntaxKind.MinusEqualsToken,
  SyntaxKind.AsteriskEqualsToken,
  SyntaxKind.AsteriskAsteriskEqualsToken,
  SyntaxKind.SlashEqualsToken,
  SyntaxKind.PercentEqualsToken,
]);

export const extractSystemRuntimeOperations = (
  system: SemanticSystem,
  currentEntityName: string,
): RuntimeOperation[] => extractRuntimeOperations(system.fn, currentEntityName);

export const extractEventRuntimeOperations = (
  event: SemanticEvent,
  currentEntityName: string,
): RuntimeOperation[] =>
  event.callback ? extractRuntimeOperations(event.callback, currentEntityName) : [];

export const extractRuntimeOperations = (
  fn: RuntimeFunctionLike,
  currentEntityName: string,
): RuntimeOperation[] => {
  const body = fn.getBody();
  if (!body) {
    return [];
  }

  const operations: RuntimeOperation[] = [];
  const callExpressions = Node.isExpression(body)
    ? [body, ...body.getDescendants()].filter(Node.isCallExpression)
    : body.getDescendantsOfKind(SyntaxKind.CallExpression);

  for (const call of callExpressions) {
    const operation = createHelperCallOperation(call);
    if (operation) {
      operations.push(operation);
    }
  }

  const binaryExpressions = Node.isExpression(body)
    ? [body, ...body.getDescendants()].filter(Node.isBinaryExpression)
    : body.getDescendantsOfKind(SyntaxKind.BinaryExpression);

  for (const expression of binaryExpressions) {
    const operation = createStateAssignmentOperation(expression, currentEntityName);
    if (operation) {
      operations.push(operation);
    }
  }

  return operations;
};

function createHelperCallOperation(call: CallExpression): RuntimeHelperCallOperation | undefined {
  const callee = call.getExpression();
  if (!Node.isIdentifier(callee)) {
    return undefined;
  }

  const helper = callee.getText();
  if (!ALLOWED_FUNCTION_BODY_CALLS.has(helper) || NON_RUNTIME_HELPERS.has(helper)) {
    return undefined;
  }

  return {
    kind: "helper-call",
    helper: helper as RuntimeHelperName,
    call,
  };
}

function createStateAssignmentOperation(
  expression: BinaryExpression,
  currentEntityName: string,
): RuntimeStateAssignmentOperation | undefined {
  const operator = expression.getOperatorToken().getKind();
  if (!ASSIGNMENT_OPERATORS.has(operator)) {
    return undefined;
  }

  const targetInfo = getStateMutationTargetInfo(expression.getLeft(), currentEntityName);
  if (!targetInfo) {
    return undefined;
  }

  return {
    kind: "state-assignment",
    assignment: expression,
    entityName: targetInfo.entityName,
    stateKey: targetInfo.stateKey,
    operator,
  };
}

function getStateMutationTargetInfo(
  expression: Expression,
  currentEntityName: string,
): { entityName: string; stateKey?: string } | null {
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
}

function getPropertyAccessChain(expression: PropertyAccessExpression): string[] | null {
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
}

export type {
  RuntimeHelperCallOperation,
  RuntimeHelperName,
  RuntimeOperation,
  RuntimeStateAssignmentOperation,
  RuntimeFunctionLike,
} from "./types";
