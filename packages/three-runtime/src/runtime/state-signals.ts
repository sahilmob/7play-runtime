import type { ThreeRuntimeWorld } from "./types";

export type RuntimeStateSignalListener = (next: unknown, prev: unknown) => void;

type RuntimeStateSignalFieldRegistry = {
  listeners: Map<number, Set<RuntimeStateSignalListener>>;
  versions: number[];
};

export type RuntimeStateSignalRegistry = {
  entityFields: Map<number, Set<string>>;
  stores: Map<string, Map<string, RuntimeStateSignalFieldRegistry>>;
};

export function createRuntimeStateSignalRegistry(): RuntimeStateSignalRegistry {
  return {
    entityFields: new Map(),
    stores: new Map(),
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

  const fieldRegistry = getOrCreateRuntimeStateSignalFieldRegistry(world, storeId, field);
  fieldRegistry.versions[entity] = (fieldRegistry.versions[entity] ?? 0) + 1;

  const listeners = fieldRegistry.listeners.get(entity);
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
  const fieldRegistry = getOrCreateRuntimeStateSignalFieldRegistry(world, storeId, field);
  let entityListeners = fieldRegistry.listeners.get(entity);
  if (!entityListeners) {
    entityListeners = new Set();
    fieldRegistry.listeners.set(entity, entityListeners);
  }
  entityListeners.add(listener);

  let entityFields = world.stateSignals.entityFields.get(entity);
  if (!entityFields) {
    entityFields = new Set();
    world.stateSignals.entityFields.set(entity, entityFields);
  }
  entityFields.add(resolveRuntimeStateSignalFieldKey(storeId, field));

  return () => {
    entityListeners.delete(listener);
    if (entityListeners.size === 0) {
      fieldRegistry.listeners.delete(entity);
      pruneRuntimeStateSignalFieldRegistry(world, storeId, field);
    }
    const ownedFields = world.stateSignals.entityFields.get(entity);
    if (!ownedFields) {
      return;
    }
    if (!fieldRegistry.listeners.has(entity)) {
      ownedFields.delete(resolveRuntimeStateSignalFieldKey(storeId, field));
    }
    if (ownedFields.size === 0) {
      world.stateSignals.entityFields.delete(entity);
    }
  };
}

export function getRuntimeStateSignalVersion(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
  entity: number,
): number {
  return getRuntimeStateSignalFieldRegistry(world, storeId, field)?.versions[entity] ?? 0;
}

export function disposeRuntimeEntityStateSignals(world: ThreeRuntimeWorld, entity: number): void {
  if (!world.stateSignals) {
    return;
  }
  const fields = world.stateSignals.entityFields.get(entity);
  if (fields) {
    for (const fieldKey of fields) {
      const [storeId, field] = resolveRuntimeStateSignalFieldParts(fieldKey);
      const fieldRegistry = getRuntimeStateSignalFieldRegistry(world, storeId, field);
      fieldRegistry?.listeners.delete(entity);
      pruneRuntimeStateSignalFieldRegistry(world, storeId, field);
    }
    world.stateSignals.entityFields.delete(entity);
  }

  for (const storeFields of world.stateSignals.stores.values()) {
    for (const fieldRegistry of storeFields.values()) {
      if (fieldRegistry.versions[entity] !== undefined) {
        fieldRegistry.versions[entity] = 0;
      }
    }
  }
}

function getRuntimeStateSignalFieldRegistry(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
): RuntimeStateSignalFieldRegistry | undefined {
  return world.stateSignals.stores.get(storeId)?.get(field);
}

function getOrCreateRuntimeStateSignalFieldRegistry(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
): RuntimeStateSignalFieldRegistry {
  let storeFields = world.stateSignals.stores.get(storeId);
  if (!storeFields) {
    storeFields = new Map();
    world.stateSignals.stores.set(storeId, storeFields);
  }

  let fieldRegistry = storeFields.get(field);
  if (!fieldRegistry) {
    fieldRegistry = {
      listeners: new Map(),
      versions: [],
    };
    storeFields.set(field, fieldRegistry);
  }

  return fieldRegistry;
}

function pruneRuntimeStateSignalFieldRegistry(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
): void {
  const storeFields = world.stateSignals.stores.get(storeId);
  const fieldRegistry = storeFields?.get(field);
  if (!storeFields || !fieldRegistry) {
    return;
  }
  if (fieldRegistry.listeners.size > 0) {
    return;
  }
  storeFields.delete(field);
  if (storeFields.size === 0) {
    world.stateSignals.stores.delete(storeId);
  }
}

function resolveRuntimeStateSignalFieldKey(storeId: string, field: string): string {
  return `${storeId}.${field}`;
}

function resolveRuntimeStateSignalFieldParts(fieldKey: string): [string, string] {
  const dotIndex = fieldKey.indexOf(".");
  if (dotIndex < 0) {
    return [fieldKey, ""];
  }
  return [fieldKey.slice(0, dotIndex), fieldKey.slice(dotIndex + 1)];
}
