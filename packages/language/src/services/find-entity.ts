import type { AstNode } from "langium";
import { isEntity, type Entity } from "@/generated/ast";

export function findEntity(node: AstNode | undefined): Entity | undefined {
  let current: AstNode | undefined = node;

  while (current) {
    if (isEntity(current)) {
      return current;
    }
    current = current.$container;
  }

  return undefined;
}
