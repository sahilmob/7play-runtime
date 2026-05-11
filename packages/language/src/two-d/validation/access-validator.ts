import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBuiltinScalar,
  isEntity,
  isGenericRefExpr,
  isPropertyAccess,
  isSetSystem,
  isSoundControllerSystem,
} from "@/generated/ast";
import { resolveControllerAccess, resolveEntityAccess } from "@/two-d/semantics/access";

export function validateAccessesInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (!isGenericRefExpr(current)) {
      return;
    }

    const target = current.target.ref;
    if (!target) {
      return;
    }

    if (isBuiltinScalar(target)) {
      if (current.access.length > 0) {
        accept(
          "error",
          `Builtin scalar '${target.name}' does not support property or call access.`,
          {
            node: current,
            property: "access",
          },
        );
      }
      return;
    }

    if (isEntity(target)) {
      const resolution = resolveEntityAccess(target, current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
      }
      return;
    }

    if (isSoundControllerSystem(target)) {
      const resolution = resolveControllerAccess(current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
        return;
      }

      if (
        isSetSystem(current.$container) &&
        current.$container.target === current &&
        !(current.access.length === 1 && isPropertyAccess(current.access[0]))
      ) {
        accept("error", "Only sound controller properties can be assignment targets.", {
          node: current,
          property: "access",
        });
      }
      return;
    }

    if (isSetSystem(current.$container) && current.$container.target === current) {
      accept("error", "Only sound controller properties can be assignment targets.", {
        node: current,
        property: "target",
      });
    }
  });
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
