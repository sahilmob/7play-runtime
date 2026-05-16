import type { ThreeRuntime } from "./types";

type RuntimeSystemRegistry = {
  frame: Array<() => void>;
  update: Array<(() => void) | undefined>;
};

const registries = new WeakMap<ThreeRuntime, RuntimeSystemRegistry>();

export function attachSystemRegistry(runtime: ThreeRuntime): void {
  registries.set(runtime, {
    frame: [],
    update: [],
  });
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
  const registry = registries.get(runtime);
  if (!registry) {
    throw new Error("Runtime system registry has not been attached.");
  }
  return registry;
}
