import type { EntityId } from "bitecs";
import type { RuntimeRepeatedRenderOwnerState as OwnerRenderState, ThreeRuntime } from "./types";
import { destroyRuntimeEntity } from "./core";
import { addRuntimeCleanup } from "./cleanup";
import { OwnedInstance } from "./components/instances";
import { RuntimeFlags, Transform } from "./components/core";
import { getRuntimeQueryEntities, observeRuntimeOnRemove } from "./bitecs";
import { resolveRuntimeString } from "./string-table";

const RENDER_KEY_PREFIX = "__render:";

export function beginRepeatedRenderFrame(runtime: ThreeRuntime, entity: EntityId): void {
  getOwnerRenderState(runtime, entity).seen.clear();
}

export function reconcileOwnedEntity(
  runtime: ThreeRuntime,
  owner: EntityId,
  key: string,
  templateKey: string,
  createEntity: () => EntityId | undefined,
  updateEntity?: (entity: EntityId) => void,
): void {
  const ownerState = getOwnerRenderState(runtime, owner);
  ownerState.seen.add(key);

  let entity = runtime.world.instances.getOwnedEntity(owner, key);
  if (
    entity !== undefined &&
    resolveRuntimeString(runtime.world, OwnedInstance.template[entity]) !== templateKey
  ) {
    destroyRuntimeEntity(runtime, entity);
    entity = undefined;
  }

  if (entity === undefined) {
    entity = createEntity();
    if (entity === undefined) {
      return;
    }
    runtime.world.instances.setOwnedEntity(owner, key, entity, templateKey);
  }

  updateEntity?.(entity);
}

export function reconcileRepeatedEntity(
  runtime: ThreeRuntime,
  owner: EntityId,
  key: string,
  templateKey: string,
  createEntity: () => EntityId | undefined,
  updateEntity?: (entity: EntityId) => void,
): void {
  const ownerState = getOwnerRenderState(runtime, owner);
  ownerState.seen.add(key);

  reconcileOwnedEntity(runtime, owner, key, templateKey, createEntity, updateEntity);
}

export function endRepeatedRenderFrame(runtime: ThreeRuntime, owner: EntityId): void {
  const ownerState = runtime.world.repeatedRender.owners.get(owner);
  if (!ownerState) {
    return;
  }

  for (const entity of collectOwnedRenderEntities(runtime, owner)) {
    const key = resolveRuntimeString(runtime.world, OwnedInstance.key[entity]);
    if (key.startsWith(RENDER_KEY_PREFIX) && !ownerState.seen.has(key)) {
      destroyRuntimeEntity(runtime, entity);
    }
  }
}

function getOwnerRenderState(runtime: ThreeRuntime, entity: EntityId): OwnerRenderState {
  ensureRepeatedRenderInitialized(runtime);
  let ownerState = runtime.world.repeatedRender.owners.get(entity);
  if (!ownerState) {
    ownerState = { seen: new Set() };
    runtime.world.repeatedRender.owners.set(entity, ownerState);
  }
  return ownerState;
}

function ensureRepeatedRenderInitialized(runtime: ThreeRuntime): void {
  if (runtime.world.repeatedRender.initialized) {
    return;
  }
  runtime.world.repeatedRender.initialized = true;
  const stopTransformRemovalObserver = observeRuntimeOnRemove(
    runtime.world,
    Transform,
    (entity) => {
      clearOwnerRenderState(runtime, entity);
    },
  );
  addRuntimeCleanup(runtime, () => {
    stopTransformRemovalObserver();
    for (const entity of runtime.world.repeatedRender.owners.keys()) {
      clearOwnerRenderState(runtime, entity);
    }
    runtime.world.repeatedRender.initialized = false;
  });
}

function clearOwnerRenderState(runtime: ThreeRuntime, entity: EntityId): void {
  runtime.world.repeatedRender.owners.delete(entity);
}

function collectOwnedRenderEntities(runtime: ThreeRuntime, owner: EntityId): EntityId[] {
  const matches: EntityId[] = [];
  for (const entity of getRuntimeQueryEntities(runtime.world, [OwnedInstance, RuntimeFlags])) {
    if (RuntimeFlags.alive[entity] !== 1) {
      continue;
    }
    if (OwnedInstance.owner[entity] !== owner) {
      continue;
    }
    matches.push(entity);
  }
  return matches;
}

export function buildRepeatedRenderKey(key: string): string {
  return `${RENDER_KEY_PREFIX}${key}`;
}
