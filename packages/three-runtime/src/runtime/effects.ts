import { distinctUntilChanged, map, scan, startWith, takeWhile, type Subscription } from "rxjs";
import { Position, RuntimeFlags } from "./components/core";
import { moveRuntimeEntityTo } from "./transform-writes";
import type { ThreeRuntimeWorld } from "./types";

export function animateRuntimeMoveTo(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
  durationMs: number,
): void {
  if (entity == null || RuntimeFlags.alive[entity] !== 1) {
    return;
  }

  const startX = Position.x[entity] ?? 0;
  const startY = Position.y[entity] ?? 0;
  const startZ = Position.z[entity] ?? 0;
  const clampedDurationMs = Math.max(0, durationMs);

  if (clampedDurationMs === 0) {
    moveRuntimeEntityTo(world, entity, x, y, z);
    return;
  }

  let done = false;
  let subscription: Subscription | null = null;
  subscription = world.streams.frame
    .pipe(
      map((frame) => frame.delta * 1000),
      scan((elapsedMs, deltaMs) => elapsedMs + deltaMs, 0),
      startWith(0),
      map((elapsedMs) => Math.min(1, elapsedMs / clampedDurationMs)),
      distinctUntilChanged(),
      takeWhile((progress) => progress < 1, true),
    )
    .subscribe((progress) => {
      if (done || RuntimeFlags.alive[entity] !== 1) {
        subscription?.unsubscribe();
        return;
      }

      moveRuntimeEntityTo(
        world,
        entity,
        lerp(startX, x, progress),
        lerp(startY, y, progress),
        lerp(startZ, z, progress),
      );

      if (progress >= 1) {
        done = true;
        subscription?.unsubscribe();
      }
    });
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}
