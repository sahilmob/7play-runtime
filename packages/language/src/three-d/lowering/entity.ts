import type {
  BuildZoneComponent,
  Component,
  Entity,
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
    buildZone: [] as BuildZoneComponent[],
    dragSource: [] as Component[],
    dropTarget: [] as Component[],
    goalTarget: [] as Component[],
    sourceZone: [] as SourceZoneComponent[],
  };
  const modelSources: ModelComponent[] = [];
  const transforms: Lowered3DTransformSurface = { available: {} };
  let hasPointerTargetEvents = false;

  for (const component of entity.components) {
    switch (component.$type) {
      case "DraggableComponent":
        interactionComponents.dragSource.push(component);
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
      buildZone:
        interactionComponents.buildZone.length > 0
          ? {
              component: interactionComponents.buildZone[0],
              completeBindingName: interactionComponents.buildZone[0].complete.$refText,
              goalBindingName: interactionComponents.buildZone[0].goal.$refText,
              progressBindingName: interactionComponents.buildZone[0].progress.$refText,
              sources: interactionComponents.buildZone,
            }
          : undefined,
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
      hasPointerTargetEvents,
      sourceZone:
        interactionComponents.sourceZone.length > 0
          ? {
              component: interactionComponents.sourceZone[0],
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
