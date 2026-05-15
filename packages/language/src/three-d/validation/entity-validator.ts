import type { ValidationAcceptor } from "langium";
import type { Entity3D, Enter3DEvent, Exit3DEvent } from "@/generated/ast";
import { analyze3DNode, lower3DEntity } from "@/three-d/lowering";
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
    const loweredProgram = analyze3DNode(entity);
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
      validateOverlapsInNode(state, accept, loweredProgram);
    }
    validateInteractionHelpers(entity, accept);
    validateOverlapLifecycleEvents(entity, accept, loweredProgram);
    validateComponentSurface(entity.components, accept, loweredProgram);
    validateStatementSurface(entity.systems, accept, loweredProgram);
    validateSoundOptionDuplicates(entity.systems, accept);
    validateEventSurface(entity.events, accept, loweredProgram);
    for (const event of entity.events) {
      validateSoundOptionDuplicates(event.callbacks, accept);
    }
  }
}

function validateInteractionHelpers(entity: Entity3D, accept: ValidationAcceptor): void {
  const lowered = lower3DEntity(entity);

  if (!entity.name) {
    for (const component of lowered.dragSource?.sources ?? []) {
      accept("error", "Helper-backed drag targets must be named entities.", { node: component });
    }
    for (const component of lowered.dropTarget?.sources ?? []) {
      accept("error", "Helper-backed drop targets must be named entities.", { node: component });
    }
  }

  if (lowered.goalTarget && lowered.dropTarget) {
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

  if (lowered.model) {
    return;
  }

  const helperSources = [
    ...(lowered.dragSource?.sources ?? []),
    ...(lowered.dropTarget?.sources ?? []),
  ];
  for (const component of helperSources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a model component for ${component.$type.replace("Component", "").toLowerCase()}.`,
      { node: component },
    );
  }
}

function validateOverlapLifecycleEvents(
  entity: Entity3D,
  accept: ValidationAcceptor,
  loweredProgram: ReturnType<typeof analyze3DNode>,
): void {
  for (const event of entity.events) {
    let overlapEvent: Enter3DEvent | Exit3DEvent | undefined;
    switch (event.$type) {
      case "Enter3DEvent":
      case "Exit3DEvent":
        overlapEvent = event as Enter3DEvent | Exit3DEvent;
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

    const targetEntity = target as Entity3D;
    const targetMessage = getOverlapLifecycleEntityMessage(
      targetEntity,
      loweredProgram.entities.get(targetEntity),
    );
    if (targetMessage) {
      accept("error", targetMessage, { node: event });
    }
  }
}

function getOverlapLifecycleEntityMessage(
  entity: Entity3D,
  lowered = lower3DEntity(entity),
): string | undefined {
  if (lowered.model) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a model component for enter/exit events.`;
}
