import type { ValidationAcceptor } from "langium";
import type { Entity3D } from "@/generated/ast";
import { lower3DEntity, lower3DProgram } from "@/three-d/lowering";
import { findProgram } from "@/services/find-program";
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
    const program = findProgram(entity);
    const loweredProgram = program ? lower3DProgram(program) : undefined;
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

  if (lowered.model) {
    return;
  }

  for (const component of lowered.interactionHelperSources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a model component for ${component.$type.replace("Component", "").toLowerCase()}.`,
      { node: component },
    );
  }
}
