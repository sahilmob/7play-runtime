import { describe, expect, it } from "vitest";
import { createWorld } from "bitecs";
import { Vector3 } from "three";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeFlags, Transform } from "@/runtime/components/core";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import {
  beginRepeatedRenderFrame,
  endRepeatedRenderFrame,
  reconcileRepeatedEntity,
} from "@/runtime/repeated-render";
import type {
  RuntimeAnimationRegistry,
  RuntimeAssets,
  RuntimeCleanupRegistry,
  RuntimeDestroyRegistry,
  RuntimeDebugRegistry,
  RuntimeInstanceRegistry,
  RuntimeInteractionRegistry,
  RuntimeMetadataRegistry,
  RuntimeRegistry,
  RuntimeRepeatedRenderRegistry,
  RuntimeSpatial,
  RuntimeSystemRegistry,
  RuntimeClock,
  ThreeRuntime,
} from "@/runtime/types";

function createTestWorld() {
  const world = createWorld<{
    time: RuntimeClock;
    input: {
      pointerPosition: Vector3;
      pointerScreenX: number;
      pointerScreenY: number;
      pointerDown: boolean;
      pointerPressed: boolean;
      pointerReleased: boolean;
      moveX: number;
      moveY: number;
      moveActive: boolean;
    };
    interaction: RuntimeInteractionRegistry;
    registry: RuntimeRegistry;
    assets: RuntimeAssets;
    spatial: RuntimeSpatial;
    cleanup: RuntimeCleanupRegistry;
    destroy: RuntimeDestroyRegistry;
    systems: RuntimeSystemRegistry;
    instances: RuntimeInstanceRegistry;
    metadata: RuntimeMetadataRegistry;
    repeatedRender: RuntimeRepeatedRenderRegistry;
    animation: RuntimeAnimationRegistry;
    debug: RuntimeDebugRegistry;
  }>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: new Vector3(),
      pointerScreenX: 0,
      pointerScreenY: 0,
      pointerDown: false,
      pointerPressed: false,
      pointerReleased: false,
      moveX: 0,
      moveY: 0,
      moveActive: false,
    },
    interaction: {
      touchStartHandlers: [],
      touchBlockRules: [],
      dragStartHandlers: [],
      dragMoveHandlers: [],
      dragEndHandlers: [],
      overlapEnterRules: [],
      overlapExitRules: [],
      overlapWhileRules: [],
      overlapBooleanFlagRules: [],
      dragBooleanFlagRules: [],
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
    },
  });
  world.instances = createRuntimeInstanceRegistry(world);
  return world;
}

function createTestRuntime(): ThreeRuntime {
  const world = createTestWorld();
  return {
    world,
    space: "world3d",
    spatialProfile: {
      name: "world3d",
      projection: "perspective",
      cameraOffset: [0, 1.5, 8],
      cameraUp: [0, 1, 0],
      rotationAxis: "y",
      worldSpriteEuler: [-Math.PI / 2, 0, 0],
    },
    scene: undefined as never,
    overlayScene: undefined as never,
    camera: undefined as never,
    overlayCamera: undefined as never,
    renderer: undefined as never,
    start() {},
    dispose() {},
  };
}

function createAliveEntity(runtime: ThreeRuntime): number {
  const entity = addRuntimeEntity(runtime.world);
  addRuntimeComponent(runtime.world, RuntimeFlags, entity);
  addRuntimeComponent(runtime.world, Transform, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/repeated-render", () => {
  it("removes a conditional render when the owner stops emitting its key", () => {
    const runtime = createTestRuntime();
    const owner = createAliveEntity(runtime);
    let createdEntity: number | undefined;

    beginRepeatedRenderFrame(runtime, owner);
    reconcileRepeatedEntity(runtime, owner, "__render:token", "prefab:token", () => {
      createdEntity = createAliveEntity(runtime);
      return createdEntity;
    });
    endRepeatedRenderFrame(runtime, owner);

    expect(createdEntity).toBeDefined();
    expect(runtime.world.instances.getOwnedEntity(owner, "__render:token")).toBe(createdEntity);
    expect(RuntimeFlags.alive[createdEntity!]).toBe(1);

    beginRepeatedRenderFrame(runtime, owner);
    endRepeatedRenderFrame(runtime, owner);

    expect(runtime.world.instances.getOwnedEntity(owner, "__render:token")).toBeUndefined();
    expect(RuntimeFlags.alive[createdEntity!]).toBe(0);
  });

  it("removes only stale loop-owned render keys when the emitted set shrinks", () => {
    const runtime = createTestRuntime();
    const owner = createAliveEntity(runtime);
    let firstEntity: number | undefined;
    let secondEntity: number | undefined;

    beginRepeatedRenderFrame(runtime, owner);
    reconcileRepeatedEntity(runtime, owner, "__render:item:0", "prefab:token", () => {
      firstEntity = createAliveEntity(runtime);
      return firstEntity;
    });
    reconcileRepeatedEntity(runtime, owner, "__render:item:1", "prefab:token", () => {
      secondEntity = createAliveEntity(runtime);
      return secondEntity;
    });
    endRepeatedRenderFrame(runtime, owner);

    beginRepeatedRenderFrame(runtime, owner);
    reconcileRepeatedEntity(runtime, owner, "__render:item:0", "prefab:token", () => {
      throw new Error("existing retained entity should be reused");
    });
    endRepeatedRenderFrame(runtime, owner);

    expect(runtime.world.instances.getOwnedEntity(owner, "__render:item:0")).toBe(firstEntity);
    expect(runtime.world.instances.getOwnedEntity(owner, "__render:item:1")).toBeUndefined();
    expect(RuntimeFlags.alive[firstEntity!]).toBe(1);
    expect(RuntimeFlags.alive[secondEntity!]).toBe(0);
  });
});
