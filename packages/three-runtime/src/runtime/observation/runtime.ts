import { filter, interval, timer } from "rxjs";
import type { RuntimeInputEvent, ThreeRuntimeWorld } from "../types";
import { addRuntimeObservationCleanup, createRuntimeObservation } from "./instance";
import type { RuntimeObservationScope } from "./types";

export function observeRuntimeFrame(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
  callback: () => void,
): number {
  const observationId = createRuntimeObservation(world, scope);
  const subscription = world.streams.frame.subscribe(() => {
    callback();
  });
  addRuntimeObservationCleanup(world, observationId, () => subscription.unsubscribe());
  return observationId;
}

export function observeRuntimeTimer(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
  delayMs: number,
  callback: (delayMs: number) => void,
): number {
  const observationId = createRuntimeObservation(world, scope);
  const subscription = timer(Math.max(0, delayMs)).subscribe(() => {
    callback(delayMs);
  });
  addRuntimeObservationCleanup(world, observationId, () => subscription.unsubscribe());
  return observationId;
}

export function observeRuntimeInterval(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
  delayMs: number,
  callback: (tick: number) => void,
): number {
  const observationId = createRuntimeObservation(world, scope);
  let tickCount = 0;
  const subscription = interval(Math.max(0, delayMs)).subscribe(() => {
    tickCount += 1;
    callback(tickCount);
  });
  addRuntimeObservationCleanup(world, observationId, () => subscription.unsubscribe());
  return observationId;
}

export function observeRuntimeInputEvent(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
  eventName: RuntimeInputEvent["type"],
  callback: (event: RuntimeInputEvent) => void,
): number {
  const observationId = createRuntimeObservation(world, scope);
  const subscription = world.streams.input
    .pipe(filter((event) => event.type === eventName))
    .subscribe((event) => {
      callback(event);
    });
  addRuntimeObservationCleanup(world, observationId, () => subscription.unsubscribe());
  return observationId;
}
