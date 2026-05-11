import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBareScalarRefExpr,
  isBuiltinScalar,
  isControllerBooleanRefExpr,
  isControllerScalarRefExpr,
  isControllerAccessExpr,
  isControllerAssignmentTarget,
  isEntity,
  isEntityAccessExpr,
} from "@/generated/ast";
import { resolveControllerAccess, resolveEntityAccess } from "@/semantics/access";

export function validateAccessesInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (isBareScalarRefExpr(current)) {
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
        if (resolution.kind !== "scalar") {
          accept("error", getScalarEntityAccessErrorMessage(target, current.access, resolution), {
            node: current,
            property: "access",
          });
        }
      }
      return;
    }

    if (isControllerScalarRefExpr(current)) {
      const resolution = resolveControllerAccess(current.access);
      if (resolution.kind !== "scalar") {
        accept(
          "error",
          getScalarControllerAccessErrorMessage(current.controller.$refText, resolution),
          {
            node: current,
            property: "access",
          },
        );
      }
      return;
    }

    if (isControllerBooleanRefExpr(current)) {
      const resolution = resolveControllerAccess(current.access);
      if (resolution.kind !== "boolean") {
        accept(
          "error",
          getBooleanControllerAccessErrorMessage(current.controller.$refText, resolution),
          {
            node: current,
            property: "access",
          },
        );
      }
      return;
    }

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

function getScalarEntityAccessErrorMessage(
  entity: Parameters<typeof resolveEntityAccess>[0],
  access: Parameters<typeof resolveEntityAccess>[1],
  resolution: ReturnType<typeof resolveEntityAccess>,
): string {
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Entity access '${entity.name ?? "root"}${formatAccess(access)}' is not scalar.`;
}

function getScalarControllerAccessErrorMessage(
  controller: string,
  resolution: ReturnType<typeof resolveControllerAccess>,
): string {
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Sound controller access '${controller}' is not scalar.`;
}

function getBooleanControllerAccessErrorMessage(
  controller: string,
  resolution: ReturnType<typeof resolveControllerAccess>,
): string {
  if (resolution.kind === "invalid") {
    return resolution.message;
  }

  return `Sound controller access '${controller}' is not boolean.`;
}

function formatAccess(access: readonly { member: string }[]): string {
  return access.map((segment) => `.${segment.member}`).join("");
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
