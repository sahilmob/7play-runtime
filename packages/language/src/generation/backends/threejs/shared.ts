import type { Entity } from "@/generated/ast";
import type {
  Lowered3DEntity,
  Lowered3DProgram,
  Lowered3DStatement,
} from "@/three-d/lowering/types";

export type ThreeJsGenerationCtx = {
  bindingPrefix?: string;
  entity: Entity;
  currentEntityBinding?: string;
  resolvedEntityBindings?: WeakMap<Entity, string>;
  localBindings: Map<string, string>;
  loweredEntity?: Lowered3DEntity;
  loweredProgram?: Lowered3DProgram;
  currentStateBinding?: string;
  resolvedStateBindings?: WeakMap<Entity, string>;
  currentStateStringsBinding?: string;
  resolvedStateStringsBindings?: WeakMap<Entity, string>;
};

export type ThreeJsGenerationState = {
  deferredSpawnInvocations: string[];
  spawnGroupIndex: number;
  updateHandlerRegistrations: string[];
  touchHandlerRegistrations: string[];
  touchBlockRegistrations: string[];
  dragStartHandlerRegistrations: string[];
  dragBooleanFlagRegistrations: string[];
  dragMoveHandlerRegistrations: string[];
  dragEndHandlerRegistrations: string[];
  overlapBooleanFlagRegistrations: string[];
  overlapBooleanGovernedFlags: Set<string>;
  overlapQueueRegistrations: string[];
  overlapLifecycleRegistrations: string[];
  progressionRules: Array<{
    completeStore: string;
    entityBinding: string;
    goalStore: string;
    progressStore: string;
    stateBinding: string;
    unlockTargetStores: Record<string, string>;
    systems: Extract<
      Lowered3DStatement,
      { kind: "completeBuild" | "revealOnComplete" | "unlockOnComplete" }
    >[];
  }>;
  collectRules: Array<{
    amountStore?: string;
    capacityStore: string;
    carriedStore: string;
    entityBinding: string;
    stateBinding: string;
    stockStore: string;
    system: Extract<Lowered3DStatement, { kind: "collectInto" }>;
  }>;
  depositRules: Array<{
    carriedStore: string;
    entityBinding: string;
    goalStore: string;
    progressStore: string;
    stateBinding: string;
    system: Extract<Lowered3DStatement, { kind: "depositInto" }>;
  }>;
};

export const createRootCtx = (
  entity: Entity,
  loweredProgram?: Lowered3DProgram,
): ThreeJsGenerationCtx => ({
  entity,
  currentEntityBinding: getEntityBinding(entity),
  resolvedEntityBindings: new WeakMap([[entity, getEntityBinding(entity)]]),
  localBindings: new Map(),
  loweredEntity: loweredProgram?.entities.get(entity),
  loweredProgram,
  currentStateBinding: getStateBinding(entity),
  resolvedStateBindings: new WeakMap([[entity, getStateBinding(entity)]]),
  resolvedStateStringsBindings: new WeakMap([[entity, getStateStringsBinding(entity)]]),
});

export const createGenerationState = (): ThreeJsGenerationState => ({
  deferredSpawnInvocations: [],
  spawnGroupIndex: 0,
  updateHandlerRegistrations: [],
  touchHandlerRegistrations: [],
  touchBlockRegistrations: [],
  dragStartHandlerRegistrations: [],
  dragBooleanFlagRegistrations: [],
  dragMoveHandlerRegistrations: [],
  dragEndHandlerRegistrations: [],
  overlapBooleanFlagRegistrations: [],
  overlapBooleanGovernedFlags: new Set(),
  overlapQueueRegistrations: [],
  overlapLifecycleRegistrations: [],
  progressionRules: [],
  collectRules: [],
  depositRules: [],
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
