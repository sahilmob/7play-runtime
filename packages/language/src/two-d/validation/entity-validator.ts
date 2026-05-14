import type { ValidationAcceptor } from "langium";
import {
  isAreaComponent,
  isCircleComponent,
  isPolygonComponent,
  isRectComponent,
  isSpriteComponent,
  type Entity,
} from "@/generated/ast";
import { validateEntityStructure } from "@/two-d/validation/entity-structure-validator";
import {
  validateComponentOptionDuplicates,
  validateSoundOptionDuplicates,
} from "@/two-d/validation/options-validator";
import {
  validateComponentSurface,
  validateEventSurface,
  validateStatementSurface,
} from "@/two-d/validation/statement-surface-validator";
import { validateOverlapsInNode } from "@/two-d/validation/overlap-validator";
import { validateStateBindingKinds } from "@/two-d/validation/expression-kind-validator";
import { validateStateLocals } from "@/two-d/validation/local-scope-validator";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
    validateEntityStructure(entity, accept);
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
    validateAreaComponents(entity, accept);
    validateComponentSurface(entity.components, accept);
    validateStatementSurface(entity.systems, accept);
    validateComponentOptionDuplicates(entity.components, accept);
    validateSoundOptionDuplicates(entity.systems, accept);
    validateEventSurface(entity.events, accept);
    for (const event of entity.events) {
      validateSoundOptionDuplicates(event.callbacks, accept);
    }
  }
}

function validateAreaComponents(entity: Entity, accept: ValidationAcceptor): void {
  for (const component of entity.components) {
    if (!isAreaComponent(component)) {
      continue;
    }

    const hasShape = entity.components.some(
      (candidate) =>
        isSpriteComponent(candidate) ||
        isRectComponent(candidate) ||
        isCircleComponent(candidate) ||
        isPolygonComponent(candidate),
    );

    if (!hasShape) {
      accept(
        "error",
        `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for area.`,
        { node: component },
      );
    }
  }
}
