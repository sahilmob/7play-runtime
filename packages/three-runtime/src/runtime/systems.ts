import type { RuntimeSystemRegistry, ThreeRuntime } from "./types";

export function attachSystemRegistry(runtime: ThreeRuntime): void {
  runtime.world.systems = {
    frame: [],
    update: [],
  };
}

export function addFrameSystem(runtime: ThreeRuntime, system: () => void): void {
  getRuntimeSystemRegistry(runtime).frame.push(system);
}

export function setRuntimeEntityUpdate(
  runtime: ThreeRuntime,
  entity: number,
  handler: () => void,
): void {
  getRuntimeSystemRegistry(runtime).update[entity] = handler;
}

export function runRuntimeEntityUpdate(runtime: ThreeRuntime, entity: number): void {
  getRuntimeSystemRegistry(runtime).update[entity]?.();
}

export function runRuntimeFrameSystems(runtime: ThreeRuntime): void {
  for (const frameSystem of getRuntimeSystemRegistry(runtime).frame) {
    frameSystem();
  }
}

function getRuntimeSystemRegistry(runtime: ThreeRuntime): RuntimeSystemRegistry {
  const registry = runtime.world.systems;
  if (!registry) {
    throw new Error("Runtime system registry has not been attached.");
  }
  return registry;
}
