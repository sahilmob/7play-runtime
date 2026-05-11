import type { ValidationChecks } from "langium";
import type { SevenPlayAstType } from "@/generated/ast";
import type { SevenPlay2DServices } from "@/two-d/services";

export function registerTwoDValidationChecks(services: SevenPlay2DServices) {
  const registry = services.validation.ValidationRegistry;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Program: services.validation.ProgramValidator.validate,
    Entity: services.validation.EntityValidator.validate,
  };
  registry.register(checks, {
    ...services.validation.ProgramValidator,
    ...services.validation.EntityValidator,
  });
}
