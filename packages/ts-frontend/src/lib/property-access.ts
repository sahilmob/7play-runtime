import { Node, type PropertyAccessExpression } from "ts-morph";

export function getPropertyAccessChain(expression: PropertyAccessExpression): string[] | null {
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
