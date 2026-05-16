import type { Entity } from "@/generated/ast";
import type {
  Lowered3DEntity,
  Lowered3DProgram,
  Lowered3DStatement,
} from "@/three-d/lowering/types";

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
  localBindings: new Map(),
  loweredEntity: loweredProgram?.entities.get(entity),
  loweredProgram,
  stateBinding: getStateBinding(entity),
});

export const createGenerationState = (): ThreeJsGenerationState => ({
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

export const getLocalName = (name: string): string => `local_${name}`;

export const getSoundControllerBinding = (name: string | undefined): string =>
  `soundController_${name ?? "unnamed"}`;
