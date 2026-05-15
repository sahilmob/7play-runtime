import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBuiltinScalar,
  isEntity,
  isGenericRefExpr,
  isPointerTarget,
  isSetSystem,
  isSoundControllerSystem,
  isVec3RefExpr,
} from "@/generated/ast";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/three-d/semantics/access";
import { resolvePointerAccess } from "@/three-d/semantics/pointer-access";
import { walkAst } from "@/validation/validation-utils";

export function validateAccessesInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (!isGenericRefExpr(current) && !isVec3RefExpr(current)) {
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

      if (isSetSystem(current.$container) && current.$container.target === current) {
        accept("error", "3D entity properties are not valid assignment targets yet.", {
          node: current,
          property: "target",
        });
      }
      return;
    }

    if (isPointerTarget(target)) {
      const resolution = resolvePointerAccess(current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
      }

      if (isSetSystem(current.$container) && current.$container.target === current) {
        accept("error", "Pointer values are read-only and cannot be assignment targets.", {
          node: current,
          property: "target",
        });
      }
      return;
    }

    if (isSoundControllerSystem(target)) {
      const resolution = resolveSoundControllerAccess(current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
        });
      }

      if (isSetSystem(current.$container) && current.$container.target === current) {
        accept("error", "Only local assignment targets are supported in 3D for now.", {
          node: current,
          property: "target",
        });
      }
      return;
    }

    const stateResolution = resolveStateAccess(target, current.access);
    if (stateResolution) {
      if (stateResolution.kind === "invalid") {
        accept("error", stateResolution.message, {
          node: current,
          property: "access",
        });
        return;
      }

      return;
    }

    if (isSetSystem(current.$container) && current.$container.target === current) {
      accept("error", "Only local or state assignment targets are supported in 3D for now.", {
        node: current,
        property: "target",
      });
    }
  });
}
