import { createStoreComponent, createTagComponent } from "../component-store";
import type { ThreeRuntimeWorld } from "../types";

export const Touchable = createTagComponent();
export const Draggable = createTagComponent();
export const DragFollowPointer = createTagComponent();
export const OverlapLifecycle = createTagComponent();
export const TouchState = createStoreComponent({ queuedStart: "ui8" });
export const DragState = createStoreComponent({
  active: "ui8",
  queuedStart: "ui8",
  queuedMove: "ui8",
  queuedEnd: "ui8",
});

export function registerTouchStartHandler(
  world: ThreeRuntimeWorld,
  entity: number,
  handler: (event: PointerEvent) => void,
): void {
  world.interaction.touchStartHandlers[entity] = handler;
}

export function registerTouchBlock(
  world: ThreeRuntimeWorld,
  entity: number,
  blockStore: { [index: number]: number },
  blockIndex: number,
): void {
  (world.interaction.touchBlockRules[entity] ??= []).push({
    blockStore,
    blockIndex,
  });
}

export function registerDragHandlers(
  world: ThreeRuntimeWorld,
  entity: number,
  handlers: {
    start?: (event: PointerEvent) => void;
    move?: (event: PointerEvent) => void;
    end?: (event: PointerEvent) => void;
  },
): void {
  if (handlers.start) {
    world.interaction.dragStartHandlers[entity] = handlers.start;
  }
  if (handlers.move) {
    world.interaction.dragMoveHandlers[entity] = handlers.move;
  }
  if (handlers.end) {
    world.interaction.dragEndHandlers[entity] = handlers.end;
  }
}

export function registerDragBooleanFlag(
  world: ThreeRuntimeWorld,
  entity: number,
  flagStore: { [index: number]: number },
  flagIndex: number,
): void {
  (world.interaction.dragBooleanFlagRules[entity] ??= []).push({ flagStore, flagIndex });
}

export function registerOverlapEnter(
  world: ThreeRuntimeWorld,
  entity: number,
  target: number,
  callback: () => void,
): void {
  (world.interaction.overlapEnterRules[entity] ??= []).push({ target, active: false, callback });
}

export function registerOverlapExit(
  world: ThreeRuntimeWorld,
  entity: number,
  target: number,
  callback: () => void,
): void {
  (world.interaction.overlapExitRules[entity] ??= []).push({ target, active: false, callback });
}

export function registerOverlapBooleanFlag(
  world: ThreeRuntimeWorld,
  entity: number,
  target: number,
  flagStore: { [index: number]: number },
  flagIndex: number,
  options?: {
    gateStore?: { [index: number]: number };
    gateIndex?: number;
  },
): void {
  (world.interaction.overlapBooleanFlagRules[entity] ??= []).push({
    target,
    flagIndex,
    flagStore,
    gateIndex: options?.gateIndex,
    gateStore: options?.gateStore,
  });
}

export function registerOverlapQueue(
  world: ThreeRuntimeWorld,
  entity: number,
  target: number,
  queueStore: { [index: number]: number },
  queueIndex: number,
  options?: {
    gateStore?: { [index: number]: number };
    gateIndex?: number;
    blockStore?: { [index: number]: number };
    blockIndex?: number;
  },
): void {
  (world.interaction.overlapQueueRules[entity] ??= []).push({
    target,
    active: false,
    queueStore,
    queueIndex,
    gateIndex: options?.gateIndex,
    gateStore: options?.gateStore,
    blockIndex: options?.blockIndex,
    blockStore: options?.blockStore,
  });
}
