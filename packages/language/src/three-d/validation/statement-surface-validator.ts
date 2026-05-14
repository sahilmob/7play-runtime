import type { ValidationAcceptor } from "langium";
import { isCallSystem, type Component, type Event, type Statement } from "@/generated/ast";
import { getInvalidCallSystemMessage } from "@/three-d/semantics/calls";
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

export function validateComponentSurface(
  components: readonly Component[],
  accept: ValidationAcceptor,
): void {
  validateComponentLocals(components, accept);

  for (const component of components) {
    validateAccessesInNode(component, accept);
    validateExpressionKindsInComponent(component, accept);
    validateOverlapsInNode(component, accept);
  }
}

export function validateStatementSurface(
  systems: readonly Statement[],
  accept: ValidationAcceptor,
): void {
  validateSystemBlockLocals(systems, accept);

  for (const system of systems) {
    validateAccessesInNode(system, accept);
    validateExpressionKindsInSystem(system, accept);
    validateOverlapsInNode(system, accept);
    if (isCallSystem(system)) {
      const message = getInvalidCallSystemMessage(system);
      if (message) {
        accept("error", message, { node: system, property: "args" });
      }
    }
  }
}

export function validateEventSurface(events: readonly Event[], accept: ValidationAcceptor): void {
  for (const event of events) {
    validateAccessesInNode(event, accept);
    validateOverlapsInNode(event, accept);
    validateStatementSurface(event.callbacks, accept);
  }
}
