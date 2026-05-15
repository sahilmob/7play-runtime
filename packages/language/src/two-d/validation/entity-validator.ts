import type { ValidationAcceptor } from "langium";
import { type Entity } from "@/generated/ast";
import { lower2DEntity, lower2DProgram } from "@/two-d/lowering";
import { findProgram } from "@/services/find-program";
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
    const program = findProgram(entity);
    const loweredProgram = program ? lower2DProgram(program) : undefined;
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
    validatePointerTargetComponents(entity, accept);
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

function validateAreaComponents(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);
  const area = lowered.area;

  if (!area || lowered.hasShape) {
    return;
  }

  for (const component of area.sources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for area.`,
      { node: component },
    );
  }
}

function validatePointerTargetComponents(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);
  const needsPointerTarget = lowered.hasPointerTargetEvents && entity.name;

  if (!needsPointerTarget) {
    return;
  }

  if (lowered.area) {
    return;
  }

  accept("error", `Entity '${entity.name}' requires an area component for touch/drag events.`, {
    node: entity,
  });
}
