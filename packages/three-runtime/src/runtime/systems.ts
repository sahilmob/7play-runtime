import type { RuntimeSystemRegistry, ThreeRuntime } from "./types";

export function addFrameSystem(runtime: ThreeRuntime, system: () => void, priority = 0): void {
  const registry = getRuntimeSystemRegistry(runtime);
  registry.frame.push({ priority, system });
  registry.frame.sort((left, right) => left.priority - right.priority);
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
    frameSystem.system();
  }
}

function getRuntimeSystemRegistry(runtime: ThreeRuntime): RuntimeSystemRegistry {
  const registry = runtime.world.systems;
  if (!registry) {
    throw new Error("Runtime system registry has not been attached.");
  }
  return registry;
}
