import { query as queryV4 } from "bitecs";
import type { ThreeRuntime } from "./types";
import { TouchState, Touchable, touchStartHandlers } from "./components/interaction";
import { RuntimeFlags } from "./components/core";
import { createPointerRaycastHelpers } from "./spatial";
import { addFrameSystem } from "./systems";

const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function attachTouch(runtime: ThreeRuntime): void {
  const touchableQuery = defineQuery([Touchable, TouchState, RuntimeFlags]);
  const { eventHitsEntity } = createPointerRaycastHelpers(runtime);
  const queuedTouchEvents: Array<PointerEvent | undefined> = [];

  runtime.renderer.domElement.addEventListener("pointerdown", (event: PointerEvent) => {
    for (const entity of touchableQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) continue;
      if (!eventHitsEntity(event, entity)) continue;
      TouchState.queuedStart[entity] = 1;
      queuedTouchEvents[entity] = event;
    }
  });

  addFrameSystem(runtime, () => {
    for (const entity of touchableQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || TouchState.queuedStart[entity] !== 1) continue;
      TouchState.queuedStart[entity] = 0;
      const event = queuedTouchEvents[entity];
      queuedTouchEvents[entity] = undefined;
      if (event) {
        touchStartHandlers[entity]?.(event);
      }
    }
  });
}
