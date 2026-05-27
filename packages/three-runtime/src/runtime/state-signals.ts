import type { ThreeRuntimeWorld } from "./types";

export type RuntimeStateSignalListener = (next: unknown, prev: unknown) => void;

export type RuntimeStateSignalRegistry = {
  entityKeys: Map<number, Set<string>>;
  listeners: Map<string, Map<number, Set<RuntimeStateSignalListener>>>;
  versions: Map<string, number[]>;
};

export function createRuntimeStateSignalRegistry(): RuntimeStateSignalRegistry {
  return {
    entityKeys: new Map(),
    listeners: new Map(),
    versions: new Map(),
  };
}

export function commitRuntimeStateWrite(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
  entity: number,
  prev: unknown,
  next: unknown,
): void {
  if (Object.is(prev, next)) {
    return;
  }

  const key = resolveRuntimeStateSignalKey(storeId, field);
  let versions = world.stateSignals.versions.get(key);
  if (!versions) {
    versions = [];
    world.stateSignals.versions.set(key, versions);
  }
  versions[entity] = (versions[entity] ?? 0) + 1;

  const listeners = world.stateSignals.listeners.get(key)?.get(entity);
  if (!listeners || listeners.size === 0) {
    return;
  }
  for (const listener of listeners) {
    listener(next, prev);
  }
}

export function subscribeRuntimeStateSignal(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
  entity: number,
  listener: RuntimeStateSignalListener,
): () => void {
  const key = resolveRuntimeStateSignalKey(storeId, field);
  let fieldListeners = world.stateSignals.listeners.get(key);
  if (!fieldListeners) {
    fieldListeners = new Map();
    world.stateSignals.listeners.set(key, fieldListeners);
  }
  let entityListeners = fieldListeners.get(entity);
  if (!entityListeners) {
    entityListeners = new Set();
    fieldListeners.set(entity, entityListeners);
  }
  entityListeners.add(listener);

  let entityKeys = world.stateSignals.entityKeys.get(entity);
  if (!entityKeys) {
    entityKeys = new Set();
    world.stateSignals.entityKeys.set(entity, entityKeys);
  }
  entityKeys.add(key);

  return () => {
    entityListeners.delete(listener);
    if (entityListeners.size === 0) {
      fieldListeners.delete(entity);
      if (fieldListeners.size === 0) {
        world.stateSignals.listeners.delete(key);
      }
    }
    const ownedKeys = world.stateSignals.entityKeys.get(entity);
    if (!ownedKeys) {
      return;
    }
    if (!world.stateSignals.listeners.get(key)?.has(entity)) {
      ownedKeys.delete(key);
    }
    if (ownedKeys.size === 0) {
      world.stateSignals.entityKeys.delete(entity);
    }
  };
}

export function getRuntimeStateSignalVersion(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
  entity: number,
): number {
  return (
    world.stateSignals.versions.get(resolveRuntimeStateSignalKey(storeId, field))?.[entity] ?? 0
  );
}

export function disposeRuntimeEntityStateSignals(world: ThreeRuntimeWorld, entity: number): void {
  if (!world.stateSignals) {
    return;
  }
  const keys = world.stateSignals.entityKeys.get(entity);
  if (keys) {
    for (const key of keys) {
      const listeners = world.stateSignals.listeners.get(key);
      listeners?.delete(entity);
      if (listeners && listeners.size === 0) {
        world.stateSignals.listeners.delete(key);
      }
    }
    world.stateSignals.entityKeys.delete(entity);
  }

  for (const versions of world.stateSignals.versions.values()) {
    if (versions[entity] !== undefined) {
      versions[entity] = 0;
    }
  }
}

function resolveRuntimeStateSignalKey(storeId: string, field: string): string {
  return `${storeId}.${field}`;
}
