import type { ValidationAcceptor, ValidationChecks } from "langium";
import type { Entity, Event, Program, SevenPlayAstType, Sprite } from "./generated/ast.js";
import type { SevenPlayServices } from "./seven-play-module.js";

export function registerValidationChecks(services: SevenPlayServices) {
  const registry = services.validation.ValidationRegistry;
  const validator = services.validation.SevenPlayValidator;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Program: validator.validateProgram,
    Entity: validator.validateEntity,
  };
  registry.register(checks, validator);
}

export class SevenPlayValidator {
  validateProgram(program: Program, accept: ValidationAcceptor): void {
    this.validateSpritesAreUnique(program.sprites, accept);
  }

  validateEntity(entity: Entity, accept: ValidationAcceptor): void {
    this.validateEventsAreUnique(entity.events, accept);
    this.validateChildrenAreUnique(entity.children, accept);
  }

  private validateSpritesAreUnique(sprites: Sprite[], accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    const seenSrc = new Set<string>();
    sprites.forEach((s) => {
      if (seen.has(s.name)) {
        accept("error", `Duplicate sprite name: ${s.name}`, {
          node: s,
          property: "name",
        });
      } else if (seenSrc.has(s.src)) {
        accept("warning", `Duplicate sprite src: ${s.src}`, {
          node: s,
          property: "src",
        });
      } else {
        seen.add(s.name);
        seenSrc.add(s.src);
      }
    });
  }
  private validateEventsAreUnique(events: Event[], accept: ValidationAcceptor): void {
    const seen = new Set<string>();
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

  private validateChildrenAreUnique(children: Entity[], accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    children.forEach((c) => {
      if (seen.has(c.name)) {
        accept("error", `Duplicate child name: ${c.name}`, {
          node: c,
          property: "name",
        });
      } else {
        seen.add(c.name);
      }
    });
  }
}
