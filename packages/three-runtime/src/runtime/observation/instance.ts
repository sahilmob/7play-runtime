import type {
  RuntimeObservationCleanup,
  RuntimeObservationInstance,
  RuntimeObservationRegistry,
  RuntimeObservationScope,
  RuntimeObservationTick,
} from "./types";
import type { ThreeRuntimeWorld } from "../types";

export function createRuntimeObservationRegistry(): RuntimeObservationRegistry {
  return {
    entityObservationIds: new Map(),
    instances: new Map(),
    nextId: 1,
    scopeObservationIds: new Map(),
  };
}

export function createRuntimeObservation(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
): number {
  const id = world.observations.nextId++;
  const instance: RuntimeObservationInstance = {
    cleanups: new Set(),
    disposed: false,
    id,
    scope,
  };
  world.observations.instances.set(id, instance);
  indexObservationId(world, instance);
  return id;
}

export function addRuntimeObservationCleanup(
  world: ThreeRuntimeWorld,
  observationId: number,
  cleanup: RuntimeObservationCleanup,
): void {
  const instance = world.observations.instances.get(observationId);
  if (!instance || instance.disposed) {
    cleanup();
    return;
  }
  instance.cleanups.add(cleanup);
}

export function setRuntimeObservationTick(
  world: ThreeRuntimeWorld,
  observationId: number,
  tick: RuntimeObservationTick,
): void {
  const instance = world.observations.instances.get(observationId);
  if (!instance || instance.disposed) {
    return;
  }
  instance.tick = tick;
}

export function disposeRuntimeObservation(world: ThreeRuntimeWorld, observationId: number): void {
  const instance = world.observations.instances.get(observationId);
  if (!instance || instance.disposed) {
    return;
  }

  instance.disposed = true;
  world.observations.instances.delete(observationId);
  unindexObservationId(world, instance);

  const cleanups = [...instance.cleanups].reverse();
  instance.cleanups.clear();
  for (const cleanup of cleanups) {
    cleanup();
  }
}

export function disposeRuntimeObservationScope(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
): void {
  const observationIds = world.observations.scopeObservationIds.get(
    resolveRuntimeObservationScopeKey(scope),
  );
  if (!observationIds || observationIds.size === 0) {
    return;
  }

  for (const observationId of observationIds) {
    disposeRuntimeObservation(world, observationId);
  }
}

export function disposeAllRuntimeObservations(world: ThreeRuntimeWorld): void {
  for (const observationId of world.observations.instances.keys()) {
    disposeRuntimeObservation(world, observationId);
  }
}

export function disposeRuntimeEntityObservations(world: ThreeRuntimeWorld, entity: number): void {
  const observationIds = world.observations.entityObservationIds.get(entity);
  if (!observationIds || observationIds.size === 0) {
    return;
  }

  for (const observationId of observationIds) {
    disposeRuntimeObservation(world, observationId);
  }
}

export function resolveRuntimeObservationScopeKey(scope: RuntimeObservationScope): string {
  switch (scope.kind) {
    case "event":
      return `event:${scope.entity}:${scope.key}`;
    case "state":
      return `state:${scope.entity}:${scope.state}`;
    case "entity":
      return `entity:${scope.entity}`;
    case "world":
      return `world:${scope.key}`;
  }
}

export function tickRuntimeObservations(world: ThreeRuntimeWorld): void {
  for (const instance of world.observations.instances.values()) {
    if (instance.disposed) {
      continue;
    }
    instance.tick?.();
  }
}

function indexObservationId(world: ThreeRuntimeWorld, instance: RuntimeObservationInstance): void {
  const scopeKey = resolveRuntimeObservationScopeKey(instance.scope);
  let scopeObservationIds = world.observations.scopeObservationIds.get(scopeKey);
  if (!scopeObservationIds) {
    scopeObservationIds = new Set();
    world.observations.scopeObservationIds.set(scopeKey, scopeObservationIds);
  }
  scopeObservationIds.add(instance.id);

  const entity = resolveRuntimeObservationEntity(instance.scope);
  if (entity == null) {
    return;
  }

  let entityObservationIds = world.observations.entityObservationIds.get(entity);
  if (!entityObservationIds) {
    entityObservationIds = new Set();
    world.observations.entityObservationIds.set(entity, entityObservationIds);
  }
  entityObservationIds.add(instance.id);
}

function unindexObservationId(
  world: ThreeRuntimeWorld,
  instance: RuntimeObservationInstance,
): void {
  const scopeKey = resolveRuntimeObservationScopeKey(instance.scope);
  const scopeObservationIds = world.observations.scopeObservationIds.get(scopeKey);
  scopeObservationIds?.delete(instance.id);
  if (scopeObservationIds && scopeObservationIds.size === 0) {
    world.observations.scopeObservationIds.delete(scopeKey);
  }

  const entity = resolveRuntimeObservationEntity(instance.scope);
  if (entity == null) {
    return;
  }

  const entityObservationIds = world.observations.entityObservationIds.get(entity);
  entityObservationIds?.delete(instance.id);
  if (entityObservationIds && entityObservationIds.size === 0) {
    world.observations.entityObservationIds.delete(entity);
  }
}

function resolveRuntimeObservationEntity(scope: RuntimeObservationScope): number | null {
  switch (scope.kind) {
    case "event":
    case "state":
    case "entity":
      return scope.entity;
    case "world":
      return null;
  }
}
