import type { ValidationAcceptor } from "langium";
import { isCallSystem, type Component, type Event, type Statement } from "@/generated/ast";
import { getInvalidCallSystemMessage } from "@/two-d/semantics/calls";
import type { Lowered2DProgram } from "@/two-d/lowering/types";
import { validateAccessesInNode } from "@/two-d/validation/access-validator";
import {
  validateExpressionKindsInComponent,
  validateExpressionKindsInSystem,
} from "@/two-d/validation/expression-kind-validator";
import {
  validateComponentLocals,
  validateSystemBlockLocals,
} from "@/two-d/validation/local-scope-validator";
import { validateOverlapsInNode } from "@/two-d/validation/overlap-validator";

export function validateComponentSurface(
  components: readonly Component[],
  accept: ValidationAcceptor,
  loweredProgram?: Lowered2DProgram,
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
  loweredProgram?: Lowered2DProgram,
): void {
  validateSystemBlockLocals(systems, accept);

  for (const system of systems) {
    validateAccessesInNode(system, accept);
    validateExpressionKindsInSystem(system, accept);
    validateOverlapsInNode(system, accept, loweredProgram);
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
  loweredProgram?: Lowered2DProgram,
): void {
  for (const event of events) {
    validateAccessesInNode(event, accept);
    validateOverlapsInNode(event, accept, loweredProgram);
    validateStatementSurface(event.callbacks, accept, loweredProgram);
  }
}
