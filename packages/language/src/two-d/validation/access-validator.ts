import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBuiltinScalar,
  isEntity,
  isGenericRefExpr,
  isPointerTarget,
  isPropertyAccess,
  isSetSystem,
  isSoundControllerSystem,
} from "@/generated/ast";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { resolveEntityAccess } from "@/two-d/semantics/access";
import { resolvePointerAccess } from "@/two-d/semantics/pointer-access";
import { walkAst } from "@/validation/validation-utils";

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

    if (isPointerTarget(target)) {
      const resolution = resolvePointerAccess(current.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: current,
          property: "access",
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

    const stateResolution = resolveStateAccess(target, current.access);
    if (stateResolution) {
      if (stateResolution.kind === "invalid") {
        accept("error", stateResolution.message, {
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
        accept("error", "Only state properties can be assignment targets.", {
          node: current,
          property: "access",
        });
      }
      return;
    }

    if (isSetSystem(current.$container) && current.$container.target === current) {
      accept("error", "Only sound controller or state properties can be assignment targets.", {
        node: current,
        property: "target",
      });
    }
  });
}
