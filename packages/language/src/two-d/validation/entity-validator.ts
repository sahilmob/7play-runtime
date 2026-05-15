import type { ValidationAcceptor } from "langium";
import type { Entity } from "@/generated/ast";
import { analyze2DNode } from "@/two-d/lowering/analysis";
import { validateEntityStructure } from "@/two-d/validation/entity-structure-validator";
import {
  validateAreaComponents,
  validateHelperRoles,
  validatePointerTargetComponents,
} from "@/two-d/validation/helper-role-validator";
import {
  validateComponentOptionDuplicates,
  validateSoundOptionDuplicates,
} from "@/two-d/validation/options-validator";
import { validateOverlapLifecycleEvents } from "@/two-d/validation/overlap-lifecycle-validator";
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
    const loweredProgram = analyze2DNode(entity);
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
      validateOverlapsInNode(state, accept, loweredProgram);
    }
    validateAreaComponents(entity, accept);
    validateHelperRoles(entity, accept);
    validatePointerTargetComponents(entity, accept);
    validateOverlapLifecycleEvents(entity, accept, loweredProgram);
    validateComponentSurface(entity.components, accept, loweredProgram);
    validateStatementSurface(entity.systems, accept, loweredProgram);
    validateComponentOptionDuplicates(entity.components, accept);
    validateSoundOptionDuplicates(entity.systems, accept);
    validateEventSurface(entity.events, accept, loweredProgram);
    for (const event of entity.events) {
      validateSoundOptionDuplicates(event.callbacks, accept);
    }
  }
}
