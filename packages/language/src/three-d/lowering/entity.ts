import type {
  Component,
  DraggableComponent,
  Entity,
  JoystickComponent,
  ModelComponent,
} from "@/generated/ast";
import {
  build3DAccessProperties,
  type Lowered3DEntity,
  type Lowered3DTransformSurface,
} from "@/three-d/lowering/types";
import { lower3DSpawnStatements, lower3DStatementsByPhase } from "@/three-d/lowering/statements";

export function lower3DEntityStandalone(entity: Entity): Lowered3DEntity {
  const interactionComponents = {
    dragSource: [] as DraggableComponent[],
    dropTarget: [] as Component[],
    joystick: [] as JoystickComponent[],
  };
  const modelSources: ModelComponent[] = [];
  const transforms: Lowered3DTransformSurface = { available: {} };
  let hasPointerTargetEvents = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "DraggableComponent":
        interactionComponents.dragSource.push(component as DraggableComponent);
        break;
      case "JoystickComponent":
        interactionComponents.joystick.push(component as JoystickComponent);
        break;
      case "DroppableComponent":
        interactionComponents.dropTarget.push(component);
        break;
      case "ModelComponent":
        modelSources.push(component as ModelComponent);
        break;
      case "Pos3DComponent":
        transforms.available.pos = true;
        break;
      case "Rotate3DComponent":
        transforms.available.rotate = true;
        break;
      case "Scale3DComponent":
        transforms.available.scale = true;
        break;
    }
  }

  for (const event of entity.events) {
    switch (event.$type) {
      case "TouchStart3DEvent":
      case "DragStart3DEvent":
      case "DragMove3DEvent":
      case "DragEnd3DEvent":
        hasPointerTargetEvents = true;
        break;
    }
  }

  return {
    declarationSystems: [
      ...lower3DSpawnStatements(entity),
      ...lower3DStatementsByPhase(entity.systems, "declaration", entity),
    ],
    entity,
    executionSystems: lower3DStatementsByPhase(entity.systems, "execution", entity),
    interactions: {
      dragSource:
        interactionComponents.dragSource.length > 0
          ? {
              component: interactionComponents.dragSource[0],
              draggingBindingName: interactionComponents.dragSource[0].dragging?.$refText,
              sources: interactionComponents.dragSource,
            }
          : undefined,
      dropTarget:
        interactionComponents.dropTarget.length > 0
          ? { sources: interactionComponents.dropTarget }
          : undefined,
      joystick:
        interactionComponents.joystick.length > 0
          ? {
              component: interactionComponents.joystick[0],
              movingBindingName: interactionComponents.joystick[0].moving?.$refText,
              speed: interactionComponents.joystick[0].speed,
              sources: interactionComponents.joystick,
            }
          : undefined,
      hasPointerTargetEvents,
    },
    members: {
      accessProperties: build3DAccessProperties(transforms),
    },
    model: modelSources.length > 0 ? { sources: modelSources } : undefined,
    transforms,
  };
}
