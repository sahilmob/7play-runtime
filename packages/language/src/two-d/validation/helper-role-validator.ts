import type { ValidationAcceptor } from "langium";
import type { Entity } from "@/generated/ast";
import { lower2DEntity } from "@/two-d/lowering/analysis";

export function validateHelperRoles(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);
  const { interactions } = lowered;

  if (!entity.name) {
    for (const component of interactions.dragSource?.sources ?? []) {
      accept("error", "Helper-backed drag targets must be named entities.", { node: component });
    }
    for (const component of interactions.dropTarget?.sources ?? []) {
      accept("error", "Helper-backed drop targets must be named entities.", { node: component });
    }
  }

  if (!interactions.goalTarget || !interactions.dropTarget) {
    return;
  }

  for (const component of interactions.dropTarget.sources) {
    if (component.$type === "DroppableComponent") {
      accept(
        "error",
        "goalZone already implies droppable semantics. Use either droppable or goalZone, not both.",
        { node: component },
      );
    }
  }
}

export function validateAreaComponents(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);
  const area = lowered.components.area;

  if (!area || lowered.components.hasShape) {
    return;
  }

  for (const component of area.sources) {
    accept(
      "error",
      `Entity '${entity.name ?? "root"}' requires a sprite, rect, circle, or polygon component for area.`,
      { node: component },
    );
  }
}

export function validatePointerTargetComponents(entity: Entity, accept: ValidationAcceptor): void {
  const lowered = lower2DEntity(entity);
  const needsPointerTarget = lowered.interactions.hasPointerTargetEvents && entity.name;

  if (!needsPointerTarget) {
    return;
  }

  if (lowered.components.area) {
    return;
  }

  accept("error", `Entity '${entity.name}' requires an area component for touch/drag events.`, {
    node: entity,
  });
}
