import type { ThreeRuntime } from "./types";
import { TouchState, Touchable } from "./components/interaction";
import { RuntimeFlags } from "./components/core";
import { createPointerRaycastHelpers } from "./spatial";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { queryRuntime } from "./bitecs";

export function attachTouch(runtime: ThreeRuntime): void {
  const touchableQuery = queryRuntime([Touchable, TouchState, RuntimeFlags]);
  const { eventHitsEntity } = createPointerRaycastHelpers(runtime);
  const queuedTouchEvents: Array<PointerEvent | undefined> = [];
  let pendingPointerDownEvent: PointerEvent | undefined;

  const handlePointerDown = (event: PointerEvent) => {
    pendingPointerDownEvent = event;
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
    runtime.world.input.pointerDown = true;
    runtime.world.input.pointerPressed = true;
  };
  runtime.renderer.domElement.addEventListener("pointerdown", handlePointerDown);
  const clearPointerDown = () => {
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerReleased = true;
  };
  window.addEventListener("pointerup", clearPointerDown);
  window.addEventListener("pointercancel", clearPointerDown);
  addRuntimeCleanup(runtime, () => {
    runtime.renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
    window.removeEventListener("pointerup", clearPointerDown);
    window.removeEventListener("pointercancel", clearPointerDown);
    pendingPointerDownEvent = undefined;
    queuedTouchEvents.length = 0;
  });

  addFrameSystem(runtime, () => {
    if (runtime.world.input.pointerPressed && pendingPointerDownEvent) {
      for (const entity of touchableQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        if (!eventHitsEntity(pendingPointerDownEvent, entity)) continue;
        const blocked = (runtime.world.interaction.touchBlockRules[entity] ?? []).some(
          (rule) => rule.blockStore[rule.blockIndex] === 1,
        );
        if (blocked) continue;
        TouchState.queuedStart[entity] = 1;
        queuedTouchEvents[entity] = pendingPointerDownEvent;
      }
      pendingPointerDownEvent = undefined;
    }

    for (const entity of touchableQuery(runtime.world)) {
      if (
        RuntimeFlags.alive[entity] !== 1 ||
        RuntimeFlags.active[entity] !== 1 ||
        TouchState.queuedStart[entity] !== 1
      )
        continue;
      TouchState.queuedStart[entity] = 0;
      const event = queuedTouchEvents[entity];
      queuedTouchEvents[entity] = undefined;
      if (event) {
        runtime.world.interaction.touchStartHandlers[entity]?.(event);
      }
    }
  });
}
