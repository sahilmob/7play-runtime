import { defineComponent, Types } from "bitecs";

export const Touchable = defineComponent();
export const Draggable = defineComponent();
export const DragFollowPointer = defineComponent();
export const OverlapLifecycle = defineComponent();
export const TouchState = defineComponent({ queuedStart: Types.ui8 });
export const DragState = defineComponent({
  active: Types.ui8,
  queuedStart: Types.ui8,
  queuedMove: Types.ui8,
  queuedEnd: Types.ui8,
});

export const touchStartHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
export const dragStartHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
export const dragMoveHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
export const dragEndHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
export const overlapEnterRules: Array<
  Array<{ target: number; active: boolean; callback: () => void }>
> = [];
export const overlapExitRules: Array<
  Array<{ target: number; active: boolean; callback: () => void }>
> = [];
export const overlapBooleanFlagRules: Array<
  Array<{
    target: number;
    flagIndex: number;
    flagStore: { [index: number]: number };
    gateIndex?: number;
    gateStore?: { [index: number]: number };
  }>
> = [];
export const dragBooleanFlagRules: Array<
  Array<{
    flagIndex: number;
    flagStore: { [index: number]: number };
  }>
> = [];

export function registerTouchStartHandler(
  entity: number,
  handler: (event: PointerEvent) => void,
): void {
  touchStartHandlers[entity] = handler;
}

export function registerDragHandlers(
  entity: number,
  handlers: {
    start?: (event: PointerEvent) => void;
    move?: (event: PointerEvent) => void;
    end?: (event: PointerEvent) => void;
  },
): void {
  if (handlers.start) {
    dragStartHandlers[entity] = handlers.start;
  }
  if (handlers.move) {
    dragMoveHandlers[entity] = handlers.move;
  }
  if (handlers.end) {
    dragEndHandlers[entity] = handlers.end;
  }
}

export function registerDragBooleanFlag(
  entity: number,
  flagStore: { [index: number]: number },
  flagIndex: number,
): void {
  (dragBooleanFlagRules[entity] ??= []).push({ flagStore, flagIndex });
}

export function registerOverlapEnter(entity: number, target: number, callback: () => void): void {
  (overlapEnterRules[entity] ??= []).push({ target, active: false, callback });
}

export function registerOverlapExit(entity: number, target: number, callback: () => void): void {
  (overlapExitRules[entity] ??= []).push({ target, active: false, callback });
}

export function registerOverlapBooleanFlag(
  entity: number,
  target: number,
  flagStore: { [index: number]: number },
  flagIndex: number,
  options?: {
    gateStore?: { [index: number]: number };
    gateIndex?: number;
  },
): void {
  (overlapBooleanFlagRules[entity] ??= []).push({
    target,
    flagIndex,
    flagStore,
    gateIndex: options?.gateIndex,
    gateStore: options?.gateStore,
  });
}
