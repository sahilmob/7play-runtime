import type { ValidationAcceptor } from "langium";
import { type EnterEvent, type Entity, type ExitEvent } from "@/generated/ast";
import { analyze2DNode, lower2DEntity } from "@/two-d/lowering";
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

function validateHelperRoles(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);

  if (!entity.name) {
    for (const component of lowered.dragSource?.sources ?? []) {
      accept("error", "Helper-backed drag targets must be named entities.", { node: component });
    }
    for (const component of lowered.dropTarget?.sources ?? []) {
      accept("error", "Helper-backed drop targets must be named entities.", { node: component });
    }
  }

  if (!lowered.goalTarget || !lowered.dropTarget) {
    return;
  }

  for (const component of lowered.dropTarget.sources) {
    if (component.$type === "DroppableComponent") {
      accept(
        "error",
        "goalZone already implies droppable semantics. Use either droppable or goalZone, not both.",
        { node: component },
      );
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

function validateOverlapLifecycleEvents(
  entity: Entity,
  accept: ValidationAcceptor,
  loweredProgram: ReturnType<typeof analyze2DNode>,
): void {
  for (const event of entity.events) {
    let overlapEvent: EnterEvent | ExitEvent | undefined;
    switch (event.$type) {
      case "EnterEvent":
      case "ExitEvent":
        overlapEvent = event as EnterEvent | ExitEvent;
        break;
      default:
        continue;
    }

    const selfMessage = getOverlapLifecycleEntityMessage(
      entity,
      loweredProgram.entities.get(entity),
    );
    if (selfMessage) {
      accept("error", selfMessage, { node: event });
    }

    const target = overlapEvent.target.ref;
    if (!target) {
      continue;
    }

    const targetMessage = getOverlapLifecycleEntityMessage(
      target,
      loweredProgram.entities.get(target),
    );
    if (targetMessage) {
      accept("error", targetMessage, { node: event });
    }
  }
}

function getOverlapLifecycleEntityMessage(
  entity: Entity,
  lowered = lower2DEntity(entity),
): string | undefined {
  if (!lowered.area) {
    return `Entity '${entity.name ?? "root"}' requires an area component for enter/exit events.`;
  }

  if (lowered.hasShape) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for enter/exit events.`;
}
