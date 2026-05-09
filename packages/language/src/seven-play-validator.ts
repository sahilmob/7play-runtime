import type { ValidationChecks } from "langium";
import type { SevenPlayAstType } from "./generated/ast.js";
import type { SevenPlayServices } from "./seven-play-module.js";

export function registerValidationChecks(services: SevenPlayServices) {
  const registry = services.validation.ValidationRegistry;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Program: services.validation.ProgramValidator.validate,
    Entity: services.validation.EntityValidator.validate,
  };
  registry.register(checks, services.validation.ProgramValidator);
}
