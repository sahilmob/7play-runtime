import type { Entity } from "@/generated/ast";
import type { Lowered2DEntity } from "@/two-d/lowering/types";
import { lower2DEntity } from "@/two-d/lowering/analysis";

export function validateOverlapEntity(
  entity: Entity,
  lowered: Lowered2DEntity = lower2DEntity(entity),
): string | undefined {
  if (!lowered.components.area) {
    return `Entity '${entity.name ?? "root"}' requires an area component for overlaps().`;
  }

  if (lowered.components.hasShape) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for overlaps().`;
}
