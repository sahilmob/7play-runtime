import type { Entity } from "@/generated/ast";
import type { Lowered3DEntity, Lowered3DProgram } from "@/three-d/lowering/types";

export type ThreeJsGenerationCtx = {
  bindingPrefix?: string;
  entity: Entity;
  generationState?: ThreeJsGenerationState;
  currentEntityBinding?: string;
  currentRenderStatementId?: { value: number };
  resolvedEntityBindings?: WeakMap<Entity, string>;
  localBindings: Map<string, string>;
  loweredEntity?: Lowered3DEntity;
  loweredProgram?: Lowered3DProgram;
  repeatLocalBindings?: string[];
  currentStateBinding?: string;
  resolvedStateBindings?: WeakMap<Entity, string>;
  currentStateStringsBinding?: string;
  resolvedStateStringsBindings?: WeakMap<Entity, string>;
  predeclaredNumericStateBindings?: WeakSet<Entity>;
  predeclaredStringStateBindings?: WeakSet<Entity>;
};

export type ThreeJsGenerationState = {
  renderTemplateKeys: Set<string>;
  renderTemplateDeclarations: string[];
  declarationInvocations: string[];
  updateHandlerRegistrations: string[];
  touchHandlerRegistrations: string[];
  touchBlockRegistrations: string[];
  dragStartHandlerRegistrations: string[];
  dragBooleanFlagRegistrations: string[];
  dragMoveHandlerRegistrations: string[];
  dragEndHandlerRegistrations: string[];
  overlapBooleanFlagRegistrations: string[];
  overlapBooleanGovernedFlags: Set<string>;
  overlapLifecycleRegistrations: string[];
};

export const createRootCtx = (
  entity: Entity,
  loweredProgram?: Lowered3DProgram,
): ThreeJsGenerationCtx => ({
  entity,
  currentEntityBinding: getEntityBinding(entity),
  currentRenderStatementId: { value: 0 },
  resolvedEntityBindings: new WeakMap([[entity, getEntityBinding(entity)]]),
  localBindings: new Map(),
  loweredEntity: loweredProgram?.entities.get(entity),
  loweredProgram,
  repeatLocalBindings: [],
  currentStateBinding: getStateBinding(entity),
  resolvedStateBindings: new WeakMap([[entity, getStateBinding(entity)]]),
  resolvedStateStringsBindings: new WeakMap([[entity, getStateStringsBinding(entity)]]),
  predeclaredNumericStateBindings: new WeakSet(),
  predeclaredStringStateBindings: new WeakSet(),
});

export const createGenerationState = (): ThreeJsGenerationState => ({
  renderTemplateKeys: new Set(),
  renderTemplateDeclarations: [],
  declarationInvocations: [],
  updateHandlerRegistrations: [],
  touchHandlerRegistrations: [],
  touchBlockRegistrations: [],
  dragStartHandlerRegistrations: [],
  dragBooleanFlagRegistrations: [],
  dragMoveHandlerRegistrations: [],
  dragEndHandlerRegistrations: [],
  overlapBooleanFlagRegistrations: [],
  overlapBooleanGovernedFlags: new Set(),
  overlapLifecycleRegistrations: [],
});

export const getEntityBinding = (entity: Entity): string => entity.name ?? "root";

export const getStateBinding = (entity: Entity): string => `${getEntityBinding(entity)}_state`;

export const getStateStringsBinding = (entity: Entity): string =>
  `${getEntityBinding(entity)}_state_strings`;

export const resolveEntityBinding = (entity: Entity, ctx: ThreeJsGenerationCtx): string =>
  ctx.resolvedEntityBindings?.get(entity) ?? getEntityBinding(entity);

export const resolveStateBinding = (entity: Entity, ctx: ThreeJsGenerationCtx): string =>
  ctx.resolvedStateBindings?.get(entity) ?? getStateBinding(entity);

export const resolveStateStringsBinding = (entity: Entity, ctx: ThreeJsGenerationCtx): string =>
  ctx.resolvedStateStringsBindings?.get(entity) ?? getStateStringsBinding(entity);

export const getLocalName = (name: string): string => `local_${name}`;

export const getSoundControllerBinding = (name: string | undefined): string =>
  `soundController_${name ?? "unnamed"}`;
