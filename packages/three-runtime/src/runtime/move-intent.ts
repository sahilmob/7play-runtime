import type { ThreeRuntimeWorld } from "./types";

export function setRuntimeMoveIntent(
  world: ThreeRuntimeWorld,
  x: number,
  y: number,
  deadzone = 0,
): void {
  world.input.moveIntent.x = x;
  world.input.moveIntent.y = y;
  world.input.moveIntent.active = Math.hypot(x, y) > deadzone;
}

export function clearRuntimeMoveIntent(world: ThreeRuntimeWorld): void {
  setRuntimeMoveIntent(world, 0, 0, 0);
}
