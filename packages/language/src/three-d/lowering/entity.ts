import type {
  ActivatableComponent,
  BuildZoneComponent,
  CarrierComponent,
  CollectorComponent,
  Component,
  DraggableComponent,
  Entity,
  JoystickComponent,
  ModelComponent,
  SourceZoneComponent,
} from "@/generated/ast";
import {
  build3DAccessProperties,
  type Lowered3DEntity,
  type Lowered3DTransformSurface,
} from "@/three-d/lowering/types";
import { lower3DStatementsByPhase } from "@/three-d/lowering/statements";

export function lower3DEntityStandalone(entity: Entity): Lowered3DEntity {
  const interactionComponents = {
    activatable: [] as ActivatableComponent[],
    buildZone: [] as BuildZoneComponent[],
    carrier: [] as CarrierComponent[],
    collector: [] as CollectorComponent[],
    dragSource: [] as DraggableComponent[],
    dropTarget: [] as Component[],
    goalTarget: [] as Component[],
    joystick: [] as JoystickComponent[],
    revealable: [] as Component[],
    sourceZone: [] as SourceZoneComponent[],
  };
  const modelSources: ModelComponent[] = [];
  const transforms: Lowered3DTransformSurface = { available: {} };
  let hasPointerTargetEvents = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "DraggableComponent":
        interactionComponents.dragSource.push(component as DraggableComponent);
        break;
      case "CarrierComponent":
        interactionComponents.carrier.push(component as CarrierComponent);
        break;
      case "CollectorComponent":
        interactionComponents.collector.push(component as CollectorComponent);
        break;
      case "JoystickComponent":
        interactionComponents.joystick.push(component as JoystickComponent);
        break;
      case "ActivatableComponent":
        interactionComponents.activatable.push(component as ActivatableComponent);
        break;
      case "RevealableComponent":
        interactionComponents.revealable.push(component);
        break;
      case "DroppableComponent":
        interactionComponents.dropTarget.push(component);
        break;
      case "GoalZoneComponent":
        interactionComponents.dropTarget.push(component);
        interactionComponents.goalTarget.push(component);
        break;
      case "SourceZoneComponent":
        interactionComponents.sourceZone.push(component as SourceZoneComponent);
        break;
      case "BuildZoneComponent":
        interactionComponents.buildZone.push(component as BuildZoneComponent);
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
    declarationSystems: lower3DStatementsByPhase(entity.systems, "declaration", entity),
    entity,
    executionSystems: lower3DStatementsByPhase(entity.systems, "execution", entity),
    interactions: {
      activatable:
        interactionComponents.activatable.length > 0
          ? {
              component: interactionComponents.activatable[0],
              sources: interactionComponents.activatable,
              unlockedBindingName: interactionComponents.activatable[0].unlocked.$refText,
            }
          : undefined,
      buildZone:
        interactionComponents.buildZone.length > 0
          ? {
              component: interactionComponents.buildZone[0],
              completeBindingName: interactionComponents.buildZone[0].complete.$refText,
              goalBindingName: interactionComponents.buildZone[0].goal.$refText,
              hoveredBindingName: interactionComponents.buildZone[0].hovered?.$refText,
              progressBindingName: interactionComponents.buildZone[0].progress.$refText,
              sources: interactionComponents.buildZone,
            }
          : undefined,
      carrier:
        interactionComponents.carrier.length > 0
          ? {
              capacityBindingName: interactionComponents.carrier[0].capacity.$refText,
              carriedBindingName: interactionComponents.carrier[0].carried.$refText,
              component: interactionComponents.carrier[0],
              sources: interactionComponents.carrier,
            }
          : undefined,
      collector:
        interactionComponents.collector.length > 0
          ? {
              amountBindingName: interactionComponents.collector[0].amount.$refText,
              component: interactionComponents.collector[0],
              sources: interactionComponents.collector,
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
      goalTarget:
        interactionComponents.goalTarget.length > 0
          ? { sources: interactionComponents.goalTarget }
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
      revealable:
        interactionComponents.revealable.length > 0
          ? { sources: interactionComponents.revealable }
          : undefined,
      hasPointerTargetEvents,
      sourceZone:
        interactionComponents.sourceZone.length > 0
          ? {
              component: interactionComponents.sourceZone[0],
              regrowAmount: interactionComponents.sourceZone[0].regrowAmount,
              regrowDelay: interactionComponents.sourceZone[0].regrowDelay,
              sources: interactionComponents.sourceZone,
              stockBindingName: interactionComponents.sourceZone[0].stock.$refText,
            }
          : undefined,
    },
    members: {
      accessProperties: build3DAccessProperties(transforms),
    },
    model: modelSources.length > 0 ? { sources: modelSources } : undefined,
    transforms,
  };
}
