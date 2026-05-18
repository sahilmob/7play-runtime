import type {
  AnimateComponent,
  Component,
  DraggableComponent,
  Entity,
  JoystickComponent,
  ModelComponent,
  Statement,
} from "@/generated/ast";
import {
  build3DAccessProperties,
  type Lowered3DEntity,
  type Lowered3DTransformSurface,
} from "@/three-d/lowering/types";
import { lower3DSpawnStatements, lower3DStatementsByPhase } from "@/three-d/lowering/statements";

export function lower3DEntityStandalone(entity: Entity): Lowered3DEntity {
  const interactionComponents = {
    animation: [] as AnimateComponent[],
    dragSource: [] as DraggableComponent[],
    dropTarget: [] as Component[],
    joystick: [] as JoystickComponent[],
  };
  const modelSources: ModelComponent[] = [];
  const transforms: Lowered3DTransformSurface = { available: {} };
  let hasPointerTargetEvents = false;
  const visuals = getVisualStatements(entity);

  for (const component of entity.components) {
    switch (component.$type) {
      case "AnimateComponent":
        interactionComponents.animation.push(component as AnimateComponent);
        break;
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
      ...lower3DStatementsByPhase(visuals, "declaration", entity),
    ],
    entity,
    executionSystems: [
      ...lower3DStatementsByPhase(entity.systems, "execution", entity),
      ...lower3DStatementsByPhase(visuals, "execution", entity),
    ],
    interactions: {
      animation:
        interactionComponents.animation.length > 0
          ? {
              component: interactionComponents.animation[0],
              clip: interactionComponents.animation[0].clip,
              source: interactionComponents.animation[0].source?.$refText,
              fade: interactionComponents.animation[0].fade,
              sources: interactionComponents.animation,
            }
          : undefined,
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

export function getVisualStatements(entity: unknown): Statement[] {
  const visuals = (entity as { visuals?: unknown } | undefined)?.visuals;
  return Array.isArray(visuals) ? (visuals as Statement[]) : [];
}
