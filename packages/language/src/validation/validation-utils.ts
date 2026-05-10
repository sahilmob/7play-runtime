import type { AstNode, Properties, ValidationAcceptor } from "langium";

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
