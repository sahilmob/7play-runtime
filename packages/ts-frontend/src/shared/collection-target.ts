import { PREFABS } from "@/lib/constants";
import { Expression, Node } from "ts-morph";

export function resolveCollectionTargetEntityName(
  target: Expression | undefined,
): string | undefined {
  if (!target) {
    return undefined;
  }
  if (Node.isIdentifier(target)) {
    return target.getText();
  }
  if (
    Node.isPropertyAccessExpression(target) &&
    Node.isIdentifier(target.getExpression()) &&
    target.getExpression().getText() === PREFABS
  ) {
    return target.getName();
  }
  return undefined;
}
