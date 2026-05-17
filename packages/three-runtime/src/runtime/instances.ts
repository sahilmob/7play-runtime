import type { EntityId } from "bitecs";
import type { RuntimeInstanceRegistry, ThreeRuntimeWorld } from "./types";
import { OwnedInstance } from "./components/instances";
import { RuntimeFlags } from "./components/core";
import { addRuntimeComponent, getRuntimeQueryEntities, hasRuntimeComponent } from "./bitecs";

export function createRuntimeInstanceRegistry(world: ThreeRuntimeWorld): RuntimeInstanceRegistry {
  return {
    getOwnedEntity(owner, key) {
      return findOwnedEntity(world, owner, key);
    },
    setOwnedEntity(owner, key, entity, templateKey) {
      if (!hasRuntimeComponent(world, entity, OwnedInstance)) {
        addRuntimeComponent(world, OwnedInstance, entity);
      }
      OwnedInstance.owner[entity] = owner;
      world.metadata.ownedInstanceKeys[entity] = key;
      world.metadata.ownedInstanceTemplates[entity] = templateKey ?? "";

      const previousEntity = findOwnedEntity(world, owner, key, entity);
      if (previousEntity !== undefined) {
        clearOwnedEntityMetadata(world, previousEntity);
      }
    },
    deleteOwnedEntity(owner, key) {
      const entity = findOwnedEntity(world, owner, key);
      if (entity !== undefined) {
        clearOwnedEntityMetadata(world, entity);
      }
    },
    deleteEntity(entity) {
      clearOwnedEntityMetadata(world, entity);
    },
    clearOwner(owner) {
      for (const entity of collectOwnedEntitiesForOwner(world, owner)) {
        clearOwnedEntityMetadata(world, entity);
      }
    },
    clear() {
      for (const entity of getRuntimeQueryEntities(world, [OwnedInstance, RuntimeFlags])) {
        clearOwnedEntityMetadata(world, entity);
      }
    },
  };
}

function findOwnedEntity(
  world: ThreeRuntimeWorld,
  owner: number,
  key: string,
  excludedEntity?: EntityId,
): EntityId | undefined {
  for (const entity of collectOwnedEntitiesForOwner(world, owner)) {
    if (entity === excludedEntity) {
      continue;
    }
    if (world.metadata.ownedInstanceKeys[entity] === key) {
      return entity;
    }
  }
  return undefined;
}

function collectOwnedEntitiesForOwner(world: ThreeRuntimeWorld, owner: number): EntityId[] {
  const matches: EntityId[] = [];
  for (const entity of getRuntimeQueryEntities(world, [OwnedInstance, RuntimeFlags])) {
    if (RuntimeFlags.alive[entity] !== 1) {
      continue;
    }
    if (OwnedInstance.owner[entity] === owner) {
      matches.push(entity);
    }
  }
  return matches;
}

function clearOwnedEntityMetadata(world: ThreeRuntimeWorld, entity: EntityId): void {
  OwnedInstance.owner[entity] = 0;
  world.metadata.ownedInstanceKeys[entity] = "";
  world.metadata.ownedInstanceTemplates[entity] = "";
}
