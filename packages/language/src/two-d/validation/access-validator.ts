import type { AstNode, ValidationAcceptor } from "langium";
import {
  isBuiltinScalar,
  isEntity,
  type GenericRefExpr,
  isLocalBindingTarget,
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
    if (current.$type !== "GenericRefExpr" && current.$type !== "SettableRefExpr") {
      return;
    }

    const expr = current as GenericRefExpr;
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
      if (expr.access.length > 0) {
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
      return;
    }

    if (isSoundControllerSystem(target)) {
      const resolution = resolveSoundControllerAccess(expr.access);
      if (resolution.kind === "invalid") {
        accept("error", resolution.message, {
          node: expr,
          property: "access",
        });
        return;
      }

      if (
        isSetSystem(expr.$container) &&
        expr.$container.target === expr &&
        !(expr.access.length === 1 && isPropertyAccess(expr.access[0]))
      ) {
        accept("error", "Only sound controller properties can be assignment targets.", {
          node: expr,
          property: "access",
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

      if (
        isSetSystem(expr.$container) &&
        expr.$container.target === expr &&
        !(expr.access.length === 1 && isPropertyAccess(expr.access[0]))
      ) {
        accept("error", "Only state properties can be assignment targets.", {
          node: expr,
          property: "access",
        });
      }
      return;
    }

    if (isSetSystem(expr.$container) && expr.$container.target === expr) {
      accept("error", "Only sound controller or state properties can be assignment targets.", {
        node: expr,
        property: "target",
      });
    }
  });
}
