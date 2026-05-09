import type { ValidationAcceptor, ValidationChecks } from "langium";
import type { SevenPlayAstType, Program, Sprite, Entity, Event } from "./generated/ast.js";
import type { SevenPlayServices } from "./seven-play-module.js";

/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: SevenPlayServices) {
  const registry = services.validation.ValidationRegistry;
  const programValidator = services.validation.ProgramValidator;
  const entityValidator = services.validation.EntityValidator;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Program: programValidator.validate,
    Entity: entityValidator.validate,
  };
  registry.register(checks, programValidator);
}

/**
 * Implementation of custom validations.
 */
export class ProgramValidator {
  validate(program: Program, accept: ValidationAcceptor): void {
    this.validateSpritesAreUnique(program.sprites, accept);
  }
  validateSpritesAreUnique(sprites: Sprite[], accept: ValidationAcceptor) {
    const seen = new Set();
    const seenSrc = new Set();
    sprites.forEach((s) => {
      if (seen.has(s.name)) {
        accept("error", `Duplicate sprite name: ${s.name}`, {
          node: s,
          property: "name",
        });
      } else if (seenSrc.has(s.src)) {
        accept("warning", `Duplicate sprite src: ${s.name}`, {
          node: s,
          property: "src",
        });
      } else {
        seen.add(s.name);
        seenSrc.add(s.src);
      }
    });
  }
}

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
    this.validateEventsAreUnique(entity.events, accept);
  }
  validateEventsAreUnique(events: Event[], accept: ValidationAcceptor) {
    const seen = new Set();
    events.forEach((e) => {
      if (seen.has(e.name)) {
        accept("error", `Duplicate event name: ${e.name}`, {
          node: e,
          property: "name",
        });
      } else {
        seen.add(e.name);
      }
    });
  }
}
