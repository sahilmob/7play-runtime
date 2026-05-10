import { isSoundControllerSystem, type System } from "@/generated/ast";

export type EntityGenerationPhase = "declaration" | "execution";

export function getEntitySystemGenerationPhase(system: System): EntityGenerationPhase {
  if (isSoundControllerSystem(system)) {
    return "declaration";
  }

  return "execution";
}

export function isDeclarationPhaseSystem(system: System): boolean {
  return getEntitySystemGenerationPhase(system) === "declaration";
}

export function isExecutionPhaseSystem(system: System): boolean {
  return getEntitySystemGenerationPhase(system) === "execution";
}
