import type { AstNode, Properties, ValidationAcceptor } from "langium";
import { isGenericRefExpr, isLocalBindingTarget, isVec3RefExpr } from "@/generated/ast";

type DuplicateValue = string | undefined;

export function forEachDuplicateBy<T extends AstNode>(
  nodes: readonly T[],
  keyOf: (node: T) => DuplicateValue,
  visit: (node: T, value: string) => void,
): void {
  const seen = new Set<string>();
  for (const node of nodes) {
    const value = keyOf(node);
    if (value === undefined) {
      continue;
    }
    if (seen.has(value)) {
      visit(node, value);
      continue;
    }
    seen.add(value);
  }
}

export function reportDuplicateProperty<T extends AstNode>(
  accept: ValidationAcceptor,
  severity: "error" | "warning",
  node: T,
  property: Properties<T>,
  label: string,
  value: string,
): void {
  accept(severity, `Duplicate ${label}: ${value}`, {
    node,
    property,
  });
}

export function reportDuplicateNode(
  accept: ValidationAcceptor,
  severity: "error" | "warning",
  node: AstNode,
  label: string,
  value: string,
): void {
  accept(severity, `Duplicate ${label}: ${value}`, {
    node,
  });
}

export function walkAst(node: AstNode | undefined, visit: (node: AstNode) => void): void {
  if (!node) {
    return;
  }

  const visited = new Set<AstNode>();

  const visitNode = (current: AstNode) => {
    if (visited.has(current)) {
      return;
    }

    visited.add(current);
    visit(current);

    for (const [key, value] of Object.entries(current as unknown as Record<string, unknown>)) {
      if (key.startsWith("$")) {
        continue;
      }
      if (isAstNode(value)) {
        visitNode(value);
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (isAstNode(item)) {
            visitNode(item);
          }
        }
      }
    }
  };

  visitNode(node);
}

export function forEachLocalRef(
  node: AstNode | undefined,
  visit: (name: string, refNode: AstNode) => void,
): void {
  walkAst(node, (current) => {
    if (
      (isGenericRefExpr(current) || isVec3RefExpr(current)) &&
      isLocalBindingTarget(current.target.ref)
    ) {
      visit(current.target.ref.name, current);
    }
  });
}

function isAstNode(value: unknown): value is AstNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "$type" in value &&
    typeof (value as { $type: unknown }).$type === "string"
  );
}
