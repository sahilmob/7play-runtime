import type { Entity } from "@/generated/ast";
import type { Lowered2DEntity } from "@/two-d/lowering";
import { lower2DEntity } from "@/two-d/lowering";

export function validateOverlapEntity(
  entity: Entity,
  lowered: Lowered2DEntity = lower2DEntity(entity),
): string | undefined {
  if (!lowered.area) {
    return `Entity '${entity.name ?? "root"}' requires an area component for overlaps().`;
  }

  if (lowered.hasShape) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for overlaps().`;
}
