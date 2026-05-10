import type { AstNode, ValidationAcceptor } from "langium";
import {
  isControllerAccessExpr,
  isControllerAssignmentTarget,
  isEntityAccessExpr,
} from "@/generated/ast";
import { resolveControllerAccess, resolveEntityAccess } from "@/semantics/access";

export function validateAccessesInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (isEntityAccessExpr(current)) {
      const entity = current.entity.ref;
      if (!entity) {
        return;
      }

      const resolution = resolveEntityAccess(entity, current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
      }
      return;
    }

    if (isControllerAccessExpr(current)) {
      const resolution = resolveControllerAccess(current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
      }
      return;
    }

    if (isControllerAssignmentTarget(current)) {
      validateControllerAssignmentTarget(current, accept);
    }
  });
}

function validateControllerAssignmentTarget(
  target: {
    access: unknown;
  },
  accept: ValidationAcceptor,
): void {
  const resolution = resolveControllerAccess([target.access] as Parameters<
    typeof resolveControllerAccess
  >[0]);
  if (resolution.kind === "invalid") {
    accept("error", resolution.message, {
      node: target as unknown as AstNode,
      property: "access",
    });
    return;
  }
}

function walkAst(node: AstNode, visit: (node: AstNode) => void): void {
  const visited = new Set<AstNode>();

  const visitNode = (current: AstNode) => {
    if (visited.has(current)) {
      return;
    }

    visited.add(current);
    visit(current);

    for (const value of Object.values(current as unknown as Record<string, unknown>)) {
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

function isAstNode(value: unknown): value is AstNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "$type" in value &&
    typeof (value as { $type: unknown }).$type === "string"
  );
}
