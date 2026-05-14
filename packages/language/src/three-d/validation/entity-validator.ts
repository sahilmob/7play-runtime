import type { ValidationAcceptor } from "langium";
import type { Entity3D } from "@/generated/ast";
import {
  validateComponentSurface,
  validateEventSurface,
  validateStatementSurface,
} from "@/three-d/validation/statement-surface-validator";
import { validateStateBindingKinds } from "@/three-d/validation/expression-kind-validator";
import { validateStateLocals } from "@/three-d/validation/local-scope-validator";
import { validateOverlapsInNode } from "@/three-d/validation/overlap-validator";
import { validateSoundOptionDuplicates } from "@/validation/sound-options-validator";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export class EntityValidator {
  validate(entity: Entity3D, accept: ValidationAcceptor): void {
    for (const child of entity.children) {
      if (child.name === "root") {
        accept("error", "'root' is reserved for the implicit program root entity.", {
          node: child,
          property: "name",
        });
      }
    }

    forEachDuplicateBy(
      entity.children,
      (child) => child.name,
      (child, value) => {
        reportDuplicateProperty(accept, "error", child, "name", "child name", value);
      },
    );

    forEachDuplicateBy(
      entity.events,
      (event) => event.name,
      (event, value) => {
        reportDuplicateProperty(accept, "error", event, "name", "event name", value);
      },
    );

    forEachDuplicateBy(
      entity.states,
      (state) => state.name,
      (state, value) => {
        reportDuplicateProperty(accept, "error", state, "name", "state name", value);
      },
    );

    validateStateLocals(entity.states, accept);
    validateStateBindingKinds(entity.states, accept);
    for (const state of entity.states) {
      validateOverlapsInNode(state, accept);
    }
    validateComponentSurface(entity.components, accept);
    validateStatementSurface(entity.systems, accept);
    validateSoundOptionDuplicates(entity.systems, accept);
    validateEventSurface(entity.events, accept);
    for (const event of entity.events) {
      validateSoundOptionDuplicates(event.callbacks, accept);
    }
  }
}
