import { describe, expect, it } from "vitest";
import { createWorld } from "bitecs";

import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { OwnedInstance } from "@/runtime/components/instances";
import { RuntimeFlags } from "@/runtime/components/core";
import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import type {
  RuntimeAssets,
  RuntimeCleanupRegistry,
  RuntimeInstanceRegistry,
  RuntimeRegistry,
  RuntimeRepeatedRenderRegistry,
  RuntimeSpatial,
  RuntimeSystemRegistry,
} from "@/runtime/types";

function createTestWorld() {
  const world = createWorld<{
    time: { delta: number; elapsed: number };
    input: never;
    interaction: never;
    registry: RuntimeRegistry;
    assets: RuntimeAssets;
    spatial: RuntimeSpatial;
    cleanup: RuntimeCleanupRegistry;
    systems: RuntimeSystemRegistry;
    instances: RuntimeInstanceRegistry;
    metadata: {
      modelRefLabels: string[];
      ownedInstanceKeys: string[];
      ownedInstanceTemplates: string[];
      screenSpriteSources: string[];
    };
    repeatedRender: RuntimeRepeatedRenderRegistry;
  }>({
    time: { delta: 0, elapsed: 0 },
    input: undefined as never,
    interaction: undefined as never,
    registry: {
      objects: new Map(),
      getObject3D() {
        return undefined;
      },
      registerObject3D() {},
      unregisterObject3D() {
        return undefined;
      },
    },
    assets: {},
    spatial: {},
    cleanup: {
      cleanups: [],
      disposed: false,
    },
    systems: {
      frame: [],
      update: [],
    },
    instances: undefined as never,
    metadata: {
      modelRefLabels: [],
      ownedInstanceKeys: [],
      ownedInstanceTemplates: [],
      screenSpriteSources: [],
    },
    repeatedRender: {
      initialized: false,
      owners: new Map(),
    },
  });
  world.instances = createRuntimeInstanceRegistry(world);
  return world;
}

function createAliveEntity(world: ReturnType<typeof createTestWorld>): number {
  const entity = addRuntimeEntity(world);
  addRuntimeComponent(world, RuntimeFlags, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/runtime-instances", () => {
  it("tracks owned entities by owner and key", () => {
    const world = createTestWorld();
    const registry = world.instances;
    const entityA = createAliveEntity(world);
    const entityB = createAliveEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(10, "stack:1", entityB);

    expect(registry.getOwnedEntity(10, "stack:0")).toBe(entityA);
    expect(registry.getOwnedEntity(10, "stack:1")).toBe(entityB);
    expect(registry.getOwnedEntity(10, "missing")).toBeUndefined();
  });

  it("replaces previous mappings on owner/key and entity reassignment", () => {
    const world = createTestWorld();
    const registry = world.instances;
    const entityA = createAliveEntity(world);
    const entityB = createAliveEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(10, "stack:0", entityB);
    expect(registry.getOwnedEntity(10, "stack:0")).toBe(entityB);

    registry.setOwnedEntity(11, "stack:0", entityB);
    expect(registry.getOwnedEntity(10, "stack:0")).toBeUndefined();
    expect(registry.getOwnedEntity(11, "stack:0")).toBe(entityB);
  });

  it("can delete by owner/key, by entity, and by owner", () => {
    const world = createTestWorld();
    const registry = world.instances;
    const entityA = createAliveEntity(world);
    const entityB = createAliveEntity(world);
    const entityC = createAliveEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(10, "stack:1", entityB);
    registry.setOwnedEntity(11, "stack:0", entityC);

    registry.deleteOwnedEntity(10, "stack:0");
    expect(registry.getOwnedEntity(10, "stack:0")).toBeUndefined();
    expect(registry.getOwnedEntity(10, "stack:1")).toBe(entityB);

    registry.deleteEntity(entityB);
    expect(registry.getOwnedEntity(10, "stack:1")).toBeUndefined();

    registry.clearOwner(11);
    expect(registry.getOwnedEntity(11, "stack:0")).toBeUndefined();
  });

  it("clears all ownership state", () => {
    const world = createTestWorld();
    const registry = world.instances;
    const entityA = createAliveEntity(world);
    const entityB = createAliveEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(11, "stack:0", entityB);
    registry.clear();

    expect(registry.getOwnedEntity(10, "stack:0")).toBeUndefined();
    expect(registry.getOwnedEntity(11, "stack:0")).toBeUndefined();
  });

  it("stores ownership in ECS component metadata", () => {
    const world = createTestWorld();
    const registry = world.instances;
    const entity = createAliveEntity(world);

    registry.setOwnedEntity(55, "stack:0", entity, "prefab:woodBundle");

    expect(OwnedInstance.owner[entity]).toBe(55);
    expect(world.metadata.ownedInstanceKeys[entity]).toBe("stack:0");
    expect(world.metadata.ownedInstanceTemplates[entity]).toBe("prefab:woodBundle");

    registry.deleteEntity(entity);

    expect(OwnedInstance.owner[entity]).toBe(0);
    expect(world.metadata.ownedInstanceKeys[entity]).toBe("");
    expect(world.metadata.ownedInstanceTemplates[entity]).toBe("");
  });
});
