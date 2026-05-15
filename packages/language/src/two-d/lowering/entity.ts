import type { Component, Entity } from "@/generated/ast";
import {
  build2DAccessProperties,
  type Lowered2DComponentSurface,
  type Lowered2DEntity,
} from "@/two-d/lowering/types";
import { lower2DStatementsByPhase } from "@/two-d/lowering/statements";

export function lower2DEntityStandalone(entity: Entity): Lowered2DEntity {
  const areaSources: Component[] = [];
  const interactionComponents = {
    dragSource: [] as Component[],
    dropTarget: [] as Component[],
    goalTarget: [] as Component[],
  };
  const componentSurface: Lowered2DComponentSurface = {
    available: {},
    hasShape: false,
  };
  let hasDragEvents = false;
  let hasPointerTargetEvents = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "AreaComponent":
        areaSources.push(component);
        break;
      case "DraggableComponent":
        areaSources.push(component);
        interactionComponents.dragSource.push(component);
        break;
      case "DroppableComponent":
        areaSources.push(component);
        interactionComponents.dropTarget.push(component);
        break;
      case "GoalZoneComponent":
        areaSources.push(component);
        interactionComponents.dropTarget.push(component);
        interactionComponents.goalTarget.push(component);
        break;
      case "SpriteComponent":
      case "CircleComponent":
      case "PolygonComponent":
        componentSurface.hasShape = true;
        break;
      case "DirComponent":
        componentSurface.available.dir = true;
        break;
      case "OpacityComponent":
        componentSurface.available.opacity = true;
        break;
      case "PosComponent":
        componentSurface.available.pos = true;
        break;
      case "RectComponent":
        componentSurface.available.width = true;
        componentSurface.available.height = true;
        componentSurface.hasShape = true;
        break;
      case "RotateComponent":
        componentSurface.available.angle = true;
        break;
      case "SpeedComponent":
        componentSurface.available.speed = true;
        break;
      case "VelocityComponent":
        componentSurface.available.velocity = true;
        break;
    }
  }

  for (const event of entity.events) {
    switch (event.$type) {
      case "DragStartEvent":
      case "DragMoveEvent":
      case "DragEndEvent":
        hasDragEvents = true;
        hasPointerTargetEvents = true;
        break;
      case "TouchStartEvent":
        hasPointerTargetEvents = true;
        break;
    }
  }

  componentSurface.area = areaSources.length > 0 ? { sources: areaSources } : undefined;

  return {
    components: componentSurface,
    declarationSystems: lower2DStatementsByPhase(entity.systems, "declaration"),
    entity,
    executionSystems: lower2DStatementsByPhase(entity.systems, "execution"),
    interactions: {
      dragSource:
        interactionComponents.dragSource.length > 0
          ? { sources: interactionComponents.dragSource }
          : undefined,
      dropTarget:
        interactionComponents.dropTarget.length > 0
          ? { sources: interactionComponents.dropTarget }
          : undefined,
      goalTarget:
        interactionComponents.goalTarget.length > 0
          ? { sources: interactionComponents.goalTarget }
          : undefined,
      hasDragEvents,
      hasPointerTargetEvents,
    },
    members: {
      accessProperties: build2DAccessProperties(componentSurface.available),
    },
  };
}
