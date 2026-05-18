import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBuiltinScalar,
  isEntity,
  isLocalBindingTarget,
  type GenericRefExpr,
  isPointerTarget,
  isSetSystem,
  isSoundControllerSystem,
  type Vec3RefExpr,
} from "@/generated/ast";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/three-d/semantics/access";
import { resolvePointerAccess } from "@/three-d/semantics/pointer-access";
import { walkAst } from "@/validation/validation-utils";

export function validateAccessesInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (
      current.$type !== "GenericRefExpr" &&
      current.$type !== "SettableRefExpr" &&
      current.$type !== "Vec3RefExpr"
    ) {
      return;
    }

    const expr = current as GenericRefExpr | Vec3RefExpr;
    const target = expr.target.ref;
    if (!target) {
      return;
    }

    if (isBuiltinScalar(target)) {
      if (expr.access.length > 0) {
        accept(
          "error",
          `Builtin scalar '${target.name}' does not support property or call access.`,
          {
            node: expr,
            property: "access",
          },
        );
      }
      return;
    }

    if (isLocalBindingTarget(target)) {
      const localKind = (target as { valueKind?: "scalar" | "vec3" }).valueKind ?? "scalar";
      const first =
        expr.access.length > 0 && "member" in expr.access[0]
          ? expr.access[0].member?.$refText
          : undefined;
      const isVec3AxisAccess =
        localKind === "vec3" &&
        expr.access.length === 1 &&
        (first === "x" || first === "y" || first === "z");
      if (expr.access.length > 0 && !isVec3AxisAccess) {
        accept("error", `Local '${target.name}' does not support property or call access.`, {
          node: expr,
          property: "access",
        });
      }
      return;
    }

    if (isEntity(target)) {
      const stateResolution = resolveStateAccess(target, expr.access);
      if (stateResolution) {
        if (stateResolution.kind === "invalid") {
          accept("error", stateResolution.message, {
            node: expr,
            property: "access",
          });
          return;
        }
        return;
      }

      const resolution = resolveEntityAccess(target, expr.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: expr,
          property: "access",
        });
      }

      if (isSetSystem(expr.$container) && expr.$container.target === expr) {
        accept("error", "3D entity properties are not valid assignment targets yet.", {
          node: expr,
          property: "target",
        });
      }
      return;
    }

    if (isPointerTarget(target)) {
      const resolution = resolvePointerAccess(expr.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: expr,
          property: "access",
        });
      }

      if (isSetSystem(expr.$container) && expr.$container.target === expr) {
        accept("error", "Pointer values are read-only and cannot be assignment targets.", {
          node: expr,
          property: "target",
        });
      }
      return;
    }

    if (isSoundControllerSystem(target)) {
      const resolution = resolveSoundControllerAccess(expr.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: expr,
          property: "access",
        });
      }

      if (isSetSystem(expr.$container) && expr.$container.target === expr) {
        accept("error", "Only local assignment targets are supported in 3D for now.", {
          node: expr,
          property: "target",
        });
      }
      return;
    }

    const stateResolution = resolveStateAccess(target, expr.access);
    if (stateResolution) {
      if (stateResolution.kind === "invalid") {
        accept("error", stateResolution.message, {
          node: expr,
          property: "access",
        });
        return;
      }

      return;
    }

    if (isSetSystem(expr.$container) && expr.$container.target === expr) {
      accept("error", "Only local or state assignment targets are supported in 3D for now.", {
        node: expr,
        property: "target",
      });
    }
  });
}
