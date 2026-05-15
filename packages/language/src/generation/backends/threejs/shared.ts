import type { Entity } from "@/generated/ast";
import type { Lowered3DEntity, Lowered3DProgram } from "@/three-d/lowering/types";

export type ThreeJsGenerationCtx = {
  entity: Entity;
  entityBinding?: string;
  localBindings: Map<string, string>;
  loweredEntity?: Lowered3DEntity;
  loweredProgram?: Lowered3DProgram;
  stateBinding?: string;
  stateStringsBinding?: string;
};

export type ThreeJsGenerationState = {
  updateHandlerRegistrations: string[];
  touchHandlerRegistrations: string[];
  dragStartHandlerRegistrations: string[];
  dragMoveHandlerRegistrations: string[];
  dragEndHandlerRegistrations: string[];
};

export const createRootCtx = (
  entity: Entity,
  loweredProgram?: Lowered3DProgram,
): ThreeJsGenerationCtx => ({
  entity,
  localBindings: new Map(),
  loweredEntity: loweredProgram?.entities.get(entity),
  loweredProgram,
  stateBinding: getStateBinding(entity),
});

export const createGenerationState = (): ThreeJsGenerationState => ({
  updateHandlerRegistrations: [],
  touchHandlerRegistrations: [],
  dragStartHandlerRegistrations: [],
  dragMoveHandlerRegistrations: [],
  dragEndHandlerRegistrations: [],
});

export const getEntityBinding = (entity: Entity): string => entity.name ?? "root";

export const getStateBinding = (entity: Entity): string => `${getEntityBinding(entity)}_state`;

export const getStateStringsBinding = (entity: Entity): string =>
  `${getEntityBinding(entity)}_state_strings`;

export const getLocalName = (name: string): string => `local_${name}`;

export const getSoundControllerBinding = (name: string | undefined): string =>
  `soundController_${name ?? "unnamed"}`;
