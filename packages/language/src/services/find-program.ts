import type { AstNode } from "langium";
import { isProgram, type Program } from "@/generated/ast";

export function findProgram(node: AstNode): Program | undefined;
export function findProgram<T extends Program>(
  node: AstNode,
  predicate: (node: Program) => node is T,
): T | undefined;
export function findProgram<T extends Program>(
  node: AstNode,
  predicate?: (node: Program) => node is T,
): Program | T | undefined {
  let current: AstNode | undefined = node;
  while (current) {
    if (isProgram(current)) {
      if (!predicate || predicate(current)) {
        return current;
      }
      return undefined;
    }
    current = current.$container;
  }
  return undefined;
}
