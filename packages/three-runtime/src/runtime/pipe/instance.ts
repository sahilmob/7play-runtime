import type {
  RuntimePipeCleanup,
  RuntimePipeInstance,
  RuntimePipeRegistry,
  RuntimePipeScope,
  RuntimePipeTick,
} from "./types";
import type { ThreeRuntimeWorld } from "../types";

export function createRuntimePipeRegistry(): RuntimePipeRegistry {
  return {
    entityPipeIds: new Map(),
    instances: new Map(),
    nextId: 1,
    scopePipeIds: new Map(),
  };
}

export function createRuntimePipe(world: ThreeRuntimeWorld, scope: RuntimePipeScope): number {
  const id = world.pipes.nextId++;
  const instance: RuntimePipeInstance = {
    cleanups: new Set(),
    disposed: false,
    id,
    scope,
  };
  world.pipes.instances.set(id, instance);
  indexPipeId(world, instance);
  return id;
}

export function addRuntimePipeCleanup(
  world: ThreeRuntimeWorld,
  pipeId: number,
  cleanup: RuntimePipeCleanup,
): void {
  const instance = world.pipes.instances.get(pipeId);
  if (!instance || instance.disposed) {
    cleanup();
    return;
  }
  instance.cleanups.add(cleanup);
}

export function setRuntimePipeTick(
  world: ThreeRuntimeWorld,
  pipeId: number,
  tick: RuntimePipeTick,
): void {
  const instance = world.pipes.instances.get(pipeId);
  if (!instance || instance.disposed) {
    return;
  }
  instance.tick = tick;
}

export function scheduleRuntimePipeDelay(
  world: ThreeRuntimeWorld,
  pipeId: number,
  delayMs: number,
  callback: () => void,
): void {
  const instance = world.pipes.instances.get(pipeId);
  if (!instance || instance.disposed) {
    return;
  }

  let active = true;
  const cleanup = () => {
    if (!active) {
      return;
    }
    active = false;
    clearTimeout(timeoutId);
  };
  const timeoutId = setTimeout(() => {
    if (!active || instance.disposed) {
      return;
    }
    active = false;
    instance.cleanups.delete(cleanup);
    callback();
  }, delayMs);

  instance.cleanups.add(cleanup);
}

export function scheduleRuntimePipeAnimation(
  world: ThreeRuntimeWorld,
  pipeId: number,
  durationMs: number,
  onProgress: (progress: number) => void,
  onComplete: () => void,
): void {
  const instance = world.pipes.instances.get(pipeId);
  if (!instance || instance.disposed) {
    return;
  }

  let active = true;
  let elapsedMs = 0;
  const clampedDurationMs = Math.max(0, durationMs);
  const cleanup = () => {
    if (!active) {
      return;
    }
    active = false;
    if (instance.tick === tick) {
      instance.tick = undefined;
    }
  };
  const tick = () => {
    if (!active || instance.disposed) {
      return;
    }
    elapsedMs += world.time.delta * 1000;
    const progress = clampedDurationMs <= 0 ? 1 : Math.min(1, elapsedMs / clampedDurationMs);
    onProgress(progress);
    if (progress >= 1) {
      active = false;
      if (instance.tick === tick) {
        instance.tick = undefined;
      }
      instance.cleanups.delete(cleanup);
      onComplete();
    }
  };

  onProgress(0);
  instance.tick = tick;
  instance.cleanups.add(cleanup);
}

export function disposeRuntimePipe(world: ThreeRuntimeWorld, pipeId: number): void {
  const instance = world.pipes.instances.get(pipeId);
  if (!instance || instance.disposed) {
    return;
  }

  instance.disposed = true;
  world.pipes.instances.delete(pipeId);
  unindexPipeId(world, instance);

  const cleanups = [...instance.cleanups].reverse();
  instance.cleanups.clear();
  for (const cleanup of cleanups) {
    cleanup();
  }
}

export function disposeRuntimePipeScope(world: ThreeRuntimeWorld, scope: RuntimePipeScope): void {
  const pipeIds = world.pipes.scopePipeIds.get(resolveRuntimePipeScopeKey(scope));
  if (!pipeIds || pipeIds.size === 0) {
    return;
  }

  for (const pipeId of pipeIds) {
    disposeRuntimePipe(world, pipeId);
  }
}

export function disposeAllRuntimePipes(world: ThreeRuntimeWorld): void {
  for (const pipeId of world.pipes.instances.keys()) {
    disposeRuntimePipe(world, pipeId);
  }
}

export function disposeRuntimeEntityPipes(world: ThreeRuntimeWorld, entity: number): void {
  const pipeIds = world.pipes.entityPipeIds.get(entity);
  if (!pipeIds || pipeIds.size === 0) {
    return;
  }

  for (const pipeId of pipeIds) {
    disposeRuntimePipe(world, pipeId);
  }
}

export function hasRuntimePipe(world: ThreeRuntimeWorld, pipeId: number): boolean {
  return world.pipes.instances.has(pipeId);
}

export function resolveRuntimePipeScopeKey(scope: RuntimePipeScope): string {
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

export function tickRuntimePipes(world: ThreeRuntimeWorld): void {
  for (const instance of world.pipes.instances.values()) {
    if (instance.disposed) {
      continue;
    }
    instance.tick?.();
  }
}

function indexPipeId(world: ThreeRuntimeWorld, instance: RuntimePipeInstance): void {
  const scopeKey = resolveRuntimePipeScopeKey(instance.scope);
  let scopePipeIds = world.pipes.scopePipeIds.get(scopeKey);
  if (!scopePipeIds) {
    scopePipeIds = new Set();
    world.pipes.scopePipeIds.set(scopeKey, scopePipeIds);
  }
  scopePipeIds.add(instance.id);

  const entity = resolveRuntimePipeEntity(instance.scope);
  if (entity == null) {
    return;
  }

  let entityPipeIds = world.pipes.entityPipeIds.get(entity);
  if (!entityPipeIds) {
    entityPipeIds = new Set();
    world.pipes.entityPipeIds.set(entity, entityPipeIds);
  }
  entityPipeIds.add(instance.id);
}

function unindexPipeId(world: ThreeRuntimeWorld, instance: RuntimePipeInstance): void {
  const scopeKey = resolveRuntimePipeScopeKey(instance.scope);
  const scopePipeIds = world.pipes.scopePipeIds.get(scopeKey);
  scopePipeIds?.delete(instance.id);
  if (scopePipeIds && scopePipeIds.size === 0) {
    world.pipes.scopePipeIds.delete(scopeKey);
  }

  const entity = resolveRuntimePipeEntity(instance.scope);
  if (entity == null) {
    return;
  }

  const entityPipeIds = world.pipes.entityPipeIds.get(entity);
  entityPipeIds?.delete(instance.id);
  if (entityPipeIds && entityPipeIds.size === 0) {
    world.pipes.entityPipeIds.delete(entity);
  }
}

function resolveRuntimePipeEntity(scope: RuntimePipeScope): number | null {
  switch (scope.kind) {
    case "event":
    case "state":
    case "entity":
      return scope.entity;
    case "world":
      return null;
  }
}
