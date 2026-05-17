import type { ThreeRuntimeWorld } from "./types";

export function internRuntimeString(world: ThreeRuntimeWorld, value: string): number {
  const existing = world.metadata.stringIds.get(value);
  if (existing !== undefined) {
    return existing;
  }
  const id = world.metadata.stringValues.length;
  world.metadata.stringValues.push(value);
  world.metadata.stringIds.set(value, id);
  return id;
}

export function resolveRuntimeString(world: ThreeRuntimeWorld, id: number | undefined): string {
  if (id === undefined || id < 0) {
    return "";
  }
  return world.metadata.stringValues[id] ?? "";
}
