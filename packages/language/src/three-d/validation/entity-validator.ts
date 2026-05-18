import type { ValidationAcceptor } from "langium";
import type { Entity3D } from "@/generated/ast";
import { analyze3DNode } from "@/three-d/lowering/analysis";
import { getVisualStatements } from "@/three-d/lowering/entity";
import { validateHelperRoles } from "@/three-d/validation/helper-role-validator";
import { validateOverlapLifecycleEvents } from "@/three-d/validation/overlap-lifecycle-validator";
import {
  validateComponentSurface,
  validateEventSurface,
  validateStatementSurface,
  validateVisualStatementSurface,
} from "@/three-d/validation/statement-surface-validator";
import { validateStateBindingKinds } from "@/three-d/validation/expression-kind-validator";
import { validateStateLocals } from "@/three-d/validation/local-scope-validator";
import { validateOverlapsInNode } from "@/three-d/validation/overlap-validator";
import { validateSpawns } from "@/three-d/validation/spawn-validator";
import { validateSoundOptionDuplicates } from "@/validation/sound-options-validator";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export class EntityValidator {
  validate(entity: Entity3D, accept: ValidationAcceptor): void {
    validateEntityNode(entity, accept);
  }
}

function validateEntityNode(entity: Entity3D, accept: ValidationAcceptor): void {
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
  validateHelperRoles(entity, accept);
  validateSpawns(entity, accept);
  validateOverlapLifecycleEvents(entity, accept, loweredProgram);
  validateComponentSurface(entity.components, accept, loweredProgram);
  validateStatementSurface(entity.systems, accept, loweredProgram);
  validateVisualStatementSurface(getVisualStatements(entity), accept, loweredProgram);
  validateSoundOptionDuplicates(entity.systems, accept);
  validateEventSurface(entity.events, accept, loweredProgram);
  for (const event of entity.events) {
    validateSoundOptionDuplicates(event.callbacks, accept);
  }

  for (const child of entity.children) {
    validateEntityNode(child as Entity3D, accept);
  }
}
