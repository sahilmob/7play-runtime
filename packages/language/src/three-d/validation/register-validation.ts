import type { ValidationChecks } from "langium";
import type { SevenPlayAstType } from "@/generated/ast";
import type { SevenPlay3DServices } from "@/three-d/services";

export function registerThreeDValidationChecks(services: SevenPlay3DServices): void {
  const registry = services.validation.ValidationRegistry;
  const checks: ValidationChecks<SevenPlayAstType> = {
    Program: services.validation.ProgramValidator.validate,
    Entity3D: services.validation.EntityValidator.validate,
  };
  registry.register(checks, {
    ...services.validation.ProgramValidator,
    ...services.validation.EntityValidator,
  });
}
