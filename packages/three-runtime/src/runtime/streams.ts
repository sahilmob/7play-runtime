import { Subject } from "rxjs";
import { addFrameSystem } from "./systems";
import type {
  RuntimeDestroyEvent,
  RuntimeFrameEvent,
  RuntimeInputEvent,
  RuntimeStreamRegistry,
  ThreeRuntime,
  ThreeRuntimeWorld,
} from "./types";

export function createRuntimeStreamRegistry(): RuntimeStreamRegistry {
  return {
    destroy: new Subject<RuntimeDestroyEvent>(),
    frame: new Subject<RuntimeFrameEvent>(),
    input: new Subject<RuntimeInputEvent>(),
  };
}

export function attachRuntimeStreams(runtime: ThreeRuntime): void {
  addFrameSystem(
    runtime,
    () => {
      runtime.world.streams.frame.next({
        delta: runtime.world.time.delta,
        elapsed: runtime.world.time.elapsed,
      });
    },
    150,
  );
}

export function emitRuntimeInputEvent(world: ThreeRuntimeWorld, event: RuntimeInputEvent): void {
  world.streams.input.next(event);
}

export function disposeRuntimeStreams(world: ThreeRuntimeWorld): void {
  world.streams.destroy.complete();
  world.streams.frame.complete();
  world.streams.input.complete();
}
