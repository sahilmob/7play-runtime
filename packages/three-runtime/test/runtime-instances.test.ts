import { describe, expect, it } from "vitest";
import { createWorld } from "bitecs";
import { Vector3 } from "three";

import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { OwnedInstance } from "@/runtime/components/instances";
import { RuntimeFlags } from "@/runtime/components/core";
import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { createRuntimeEntityClaimRegistry } from "@/runtime/claim";
import { createRuntimeStateSignalRegistry } from "@/runtime/state-signals";
import type { ThreeRuntimeWorldState } from "@/runtime/types";

function createInstanceTestWorld() {
  const world = createWorld<ThreeRuntimeWorldState>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: new Vector3(),
      pointerScreenX: 0,
      pointerScreenY: 0,
      pointerDown: false,
      pointerPressed: false,
      pointerReleased: false,
      keyboardVersion: 0,
      keyboardEvent: {
        type: "",
        key: "",
        code: "",
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        repeat: false,
      },
      moveIntent: {
        x: 0,
        y: 0,
        active: false,
      },
    },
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
    destroy: {
      queued: new Set(),
    },
    systems: {
      frame: [],
      update: [],
    },
    transformWrites: {
      movement: { active: [], writer: [], x: [], y: [], z: [] },
      rotation: { active: [], writer: [], x: [], y: [], z: [] },
    },
    fsm: {
      definitions: [],
      ids: new Map(),
      instances: [],
      machineIds: [],
      lifecycleHooks: [],
      transitionListeners: [],
    },
    stateSignals: createRuntimeStateSignalRegistry(),
    observations: {
      entityObservationIds: new Map(),
      instances: new Map(),
      nextId: 1,
      scopeObservationIds: new Map(),
    },
    claims: createRuntimeEntityClaimRegistry(),
    pipes: {
      entityPipeIds: new Map(),
      instances: new Map(),
      nextId: 1,
      scopePipeIds: new Map(),
    },
    instances: undefined as never,
    metadata: {
      pathDefinitions: [],
      pathIds: new Map(),
      runtimeObjectIndexes: [],
      runtimeObjectSlots: [],
      namedEntitySlots: [],
      entityNames: [],
      stringValues: [""],
      stringIds: new Map([["", 0]]),
    },
    repeatedRender: {
      initialized: false,
      owners: new Map(),
    },
    animation: {
      players: new Map(),
    },
    debug: {
      inspector: false,
      overlaps: false,
      overlapsVerbose: false,
      transformConflicts: false,
    },
  });
  world.instances = createRuntimeInstanceRegistry(world);
  return world;
}

function createInstanceTestEntity(world: ReturnType<typeof createInstanceTestWorld>): number {
  const entity = addRuntimeEntity(world);
  addRuntimeComponent(world, RuntimeFlags, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/runtime-instances", () => {
  it("tracks owned entities by owner and key", () => {
    const world = createInstanceTestWorld();
    const registry = world.instances;
    const entityA = createInstanceTestEntity(world);
    const entityB = createInstanceTestEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(10, "stack:1", entityB);

    expect(registry.getOwnedEntity(10, "stack:0")).toBe(entityA);
    expect(registry.getOwnedEntity(10, "stack:1")).toBe(entityB);
    expect(registry.getOwnedEntity(10, "missing")).toBeUndefined();
  });

  it("replaces previous mappings on owner/key and entity reassignment", () => {
    const world = createInstanceTestWorld();
    const registry = world.instances;
    const entityA = createInstanceTestEntity(world);
    const entityB = createInstanceTestEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(10, "stack:0", entityB);
    expect(registry.getOwnedEntity(10, "stack:0")).toBe(entityB);

    registry.setOwnedEntity(11, "stack:0", entityB);
    expect(registry.getOwnedEntity(10, "stack:0")).toBeUndefined();
    expect(registry.getOwnedEntity(11, "stack:0")).toBe(entityB);
  });

  it("can delete by owner/key, by entity, and by owner", () => {
    const world = createInstanceTestWorld();
    const registry = world.instances;
    const entityA = createInstanceTestEntity(world);
    const entityB = createInstanceTestEntity(world);
    const entityC = createInstanceTestEntity(world);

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
    const world = createInstanceTestWorld();
    const registry = world.instances;
    const entityA = createInstanceTestEntity(world);
    const entityB = createInstanceTestEntity(world);

    registry.setOwnedEntity(10, "stack:0", entityA);
    registry.setOwnedEntity(11, "stack:0", entityB);
    registry.clear();

    expect(registry.getOwnedEntity(10, "stack:0")).toBeUndefined();
    expect(registry.getOwnedEntity(11, "stack:0")).toBeUndefined();
  });

  it("stores ownership in ECS component metadata", () => {
    const world = createInstanceTestWorld();
    const registry = world.instances;
    const entity = createInstanceTestEntity(world);

    registry.setOwnedEntity(55, "stack:0", entity, "prefab:woodBundle");

    expect(OwnedInstance.owner[entity]).toBe(55);
    expect(world.metadata.stringValues[OwnedInstance.key[entity]]).toBe("stack:0");
    expect(world.metadata.stringValues[OwnedInstance.template[entity]]).toBe("prefab:woodBundle");

    registry.deleteEntity(entity);

    expect(OwnedInstance.owner[entity]).toBe(0);
    expect(OwnedInstance.key[entity]).toBe(0);
    expect(OwnedInstance.template[entity]).toBe(0);
  });
});
