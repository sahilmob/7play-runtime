import type { ValidationAcceptor, ValidationChecks } from "langium";
import type { SevenPlayAstType, Person } from "./generated/ast.js";
import type { SevenPlayServices } from "./seven-play-module.js";

/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: SevenPlayServices) {
  const registry = services.validation.ValidationRegistry;
  const validator = services.validation.SevenPlayValidator;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Person: validator.checkPersonStartsWithCapital,
  };
  registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class SevenPlayValidator {
  checkPersonStartsWithCapital(person: Person, accept: ValidationAcceptor): void {
    if (person.name) {
      const firstChar = person.name.substring(0, 1);
      if (firstChar.toUpperCase() !== firstChar) {
        accept("warning", "Person name should start with a capital.", {
          node: person,
          property: "name",
        });
      }
    }
  }
}
