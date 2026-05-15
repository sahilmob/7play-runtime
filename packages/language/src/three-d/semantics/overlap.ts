import type { Entity } from "@/generated/ast";
import type { Lowered3DEntity } from "@/three-d/lowering/types";
import { lower3DEntity } from "@/three-d/lowering/analysis";

export function validateOverlapEntity(
  entity: Entity,
  lowered: Lowered3DEntity = lower3DEntity(entity),
): string | undefined {
  if (lowered.model) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a model component for overlaps().`;
}
