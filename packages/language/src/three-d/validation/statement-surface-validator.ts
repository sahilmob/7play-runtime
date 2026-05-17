import type { ValidationAcceptor } from "langium";
import { isCallSystem, type Component, type Event, type Statement } from "@/generated/ast";
import { getInvalidCallSystemMessage } from "@/three-d/semantics/calls";
import type { Lowered3DProgram } from "@/three-d/lowering/types";
import { validateAccessesInNode } from "@/three-d/validation/access-validator";
import {
  validateExpressionKindsInComponent,
  validateExpressionKindsInSystem,
} from "@/three-d/validation/expression-kind-validator";
import {
  validateComponentLocals,
  validateSystemBlockLocals,
} from "@/three-d/validation/local-scope-validator";
import { validateOverlapsInNode } from "@/three-d/validation/overlap-validator";
import { validateRenderTemplateStatement } from "@/three-d/validation/render-template-validator";

export function validateComponentSurface(
  components: readonly Component[],
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  validateComponentLocals(components, accept);

  for (const component of components) {
    validateAccessesInNode(component, accept);
    validateExpressionKindsInComponent(component, accept);
    validateOverlapsInNode(component, accept, loweredProgram);
  }
}

export function validateStatementSurface(
  systems: readonly Statement[],
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  validateSystemBlockLocals(systems, accept);

  for (const system of systems) {
    validateAccessesInNode(system, accept);
    validateExpressionKindsInSystem(system, accept);
    validateOverlapsInNode(system, accept, loweredProgram);
    validateRenderTemplateStatement(system, accept, loweredProgram);
    if (isCallSystem(system)) {
      const message = getInvalidCallSystemMessage(system);
      if (message) {
        accept("error", message, { node: system, property: "args" });
      }
    }
  }
}

export function validateEventSurface(
  events: readonly Event[],
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  for (const event of events) {
    validateAccessesInNode(event, accept);
    validateOverlapsInNode(event, accept, loweredProgram);
    validateStatementSurface(event.callbacks, accept, loweredProgram);
    if (event.$type !== "Update3DEvent") {
      for (const callback of event.callbacks ?? []) {
        if (callback.$type === "RenderTemplate3DSystem") {
          accept("error", "'render' is only supported in systems and update callbacks.", {
            node: callback,
          });
        }
      }
    }
  }
}
