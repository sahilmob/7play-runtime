import { Node, SyntaxKind } from "ts-morph";

export const PIPE_CAPTURE_IDENTIFIER = /^\$(\d+)$/;

export function containsPipeCapture(node: Node): boolean {
  return node
    .getDescendantsOfKind(SyntaxKind.Identifier)
    .some((identifier) => PIPE_CAPTURE_IDENTIFIER.test(identifier.getText()));
}

export function isInsideNestedFunction(node: Node, boundary: Node): boolean {
  let current = node.getParent();
  while (current && current !== boundary) {
    if (Node.isArrowFunction(current) || Node.isFunctionExpression(current)) {
      return true;
    }
    current = current.getParent();
  }
  return false;
}

export function isInsideImplicitPipeCaptureOperator(node: Node, boundary: Node): boolean {
  let current = node.getParent();
  while (current && current !== boundary) {
    if (
      Node.isCallExpression(current) &&
      Node.isIdentifier(current.getExpression()) &&
      current.getExpression().getText() !== "pipe" &&
      containsPipeCapture(current)
    ) {
      return true;
    }
    current = current.getParent();
  }
  return false;
}
