import { isSoundControllerSystem, type Statement } from "@/generated/ast";

export type EntityGenerationPhase = "declaration" | "execution";

export function getEntitySystemGenerationPhase(system: Statement): EntityGenerationPhase {
  if (isSoundControllerSystem(system)) {
    return "declaration";
  }

  return "execution";
}

export function isDeclarationPhaseSystem(system: Statement): boolean {
  return getEntitySystemGenerationPhase(system) === "declaration";
}

export function isExecutionPhaseSystem(system: Statement): boolean {
  return getEntitySystemGenerationPhase(system) === "execution";
}
