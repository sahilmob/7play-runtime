import {
  isAreaComponent,
  isCircleComponent,
  isPolygonComponent,
  isRectComponent,
  isSpriteComponent,
  type Entity,
} from "@/generated/ast";

export function validateOverlapEntity(entity: Entity): string | undefined {
  if (!entity.components.some(isAreaComponent)) {
    return `Entity '${entity.name ?? "root"}' requires an area component for overlaps().`;
  }

  if (
    entity.components.some(
      (component) =>
        isSpriteComponent(component) ||
        isRectComponent(component) ||
        isCircleComponent(component) ||
        isPolygonComponent(component),
    )
  ) {
    return undefined;
  }

  return `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for overlaps().`;
}
