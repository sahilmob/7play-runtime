import type { ValidationAcceptor } from "langium";
import { type Component, type Event, type Statement } from "@/generated/ast";
import { validateAccessesInNode } from "@/three-d/validation/access-validator";
import {
  validateExpressionKindsInComponent,
  validateExpressionKindsInSystem,
} from "@/three-d/validation/expression-kind-validator";
import {
  validateComponentLocals,
  validateSystemBlockLocals,
} from "@/three-d/validation/local-scope-validator";

export function validateComponentSurface(
  components: readonly Component[],
  accept: ValidationAcceptor,
): void {
  validateComponentLocals(components, accept);

  for (const component of components) {
    validateAccessesInNode(component, accept);
    validateExpressionKindsInComponent(component, accept);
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
  }
}

export function validateEventSurface(events: readonly Event[], accept: ValidationAcceptor): void {
  for (const event of events) {
    validateAccessesInNode(event, accept);
    validateStatementSurface(event.callbacks, accept);
  }
}
