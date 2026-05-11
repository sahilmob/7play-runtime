import type { ValidationAcceptor } from "langium";
import type { Entity } from "@/generated/ast";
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

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
    validateEntityStructure(entity, accept);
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
