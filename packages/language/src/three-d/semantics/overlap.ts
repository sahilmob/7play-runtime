import { isModelComponent, type Entity } from "@/generated/ast";

export function validateOverlapEntity(entity: Entity): string | undefined {
  if (entity.components.some(isModelComponent)) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a model component for overlaps().`;
}
