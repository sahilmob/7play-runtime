import { createWorld } from "bitecs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { addRuntimeComponent, addRuntimeEntity, getRuntimeQueryEntities } from "@/runtime/bitecs";
import { RuntimeFlags, Transform, Updatable } from "@/runtime/components/core";
import {
  activateRuntimeEntity,
  deactivateRuntimeEntity,
  destroyRuntimeEntity,
  flushQueuedRuntimeEntityDestroy,
  queueRuntimeEntityDestroy,
} from "@/runtime/core";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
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
      moveZ: number;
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
      moveZ: 0,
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
    view: "default",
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
  addRuntimeComponent(runtime.world, Updatable, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/destroy-runtime", () => {
  it("queues destruction until the queued flush step", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);

    queueRuntimeEntityDestroy(runtime, entity);

    expect(RuntimeFlags.alive[entity]).toBe(1);
    expect(runtime.world.destroy.queued.has(entity)).toBe(true);

    flushQueuedRuntimeEntityDestroy(runtime);

    expect(RuntimeFlags.alive[entity]).toBe(0);
    expect(runtime.world.destroy.queued.has(entity)).toBe(false);
  });

  it("treats duplicate queued destroys as a no-op", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);

    queueRuntimeEntityDestroy(runtime, entity);
    queueRuntimeEntityDestroy(runtime, entity);

    expect(runtime.world.destroy.queued.size).toBe(1);

    flushQueuedRuntimeEntityDestroy(runtime);
    expect(RuntimeFlags.alive[entity]).toBe(0);

    queueRuntimeEntityDestroy(runtime, entity);
    expect(runtime.world.destroy.queued.size).toBe(0);
  });

  it("still supports immediate destruction for internal runtime cleanup paths", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);

    destroyRuntimeEntity(runtime, entity);

    expect(RuntimeFlags.alive[entity]).toBe(0);
    expect(runtime.world.destroy.queued.size).toBe(0);
  });

  it("supports activation and deactivation without destroying the entity", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);

    deactivateRuntimeEntity(runtime, entity);
    expect(RuntimeFlags.alive[entity]).toBe(1);
    expect(RuntimeFlags.active[entity]).toBe(0);
    expect(RuntimeFlags.visible[entity]).toBe(1);

    activateRuntimeEntity(runtime, entity);
    expect(RuntimeFlags.alive[entity]).toBe(1);
    expect(RuntimeFlags.active[entity]).toBe(1);
    expect(RuntimeFlags.visible[entity]).toBe(1);
  });

  it("removes destroyed entities from ECS queries and clears runtime handlers", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);

    runtime.world.systems.update[entity] = () => {};
    runtime.world.interaction.touchStartHandlers[entity] = () => {};
    runtime.world.interaction.dragStartHandlers[entity] = () => {};
    runtime.world.interaction.dragMoveHandlers[entity] = () => {};
    runtime.world.interaction.dragEndHandlers[entity] = () => {};
    runtime.world.interaction.touchBlockRules[entity] = [{ blockIndex: entity, blockStore: {} }];
    runtime.world.interaction.overlapEnterRules[entity] = [
      { target: entity, active: false, callback: () => {} },
    ];
    runtime.world.interaction.overlapExitRules[entity] = [
      { target: entity, active: false, callback: () => {} },
    ];
    runtime.world.interaction.overlapWhileRules[entity] = [{ target: entity, callback: () => {} }];
    runtime.world.interaction.overlapBooleanFlagRules[entity] = [
      { target: entity, flagIndex: entity, flagStore: {} },
    ];
    runtime.world.interaction.dragBooleanFlagRules[entity] = [{ flagIndex: entity, flagStore: {} }];

    queueRuntimeEntityDestroy(runtime, entity);
    flushQueuedRuntimeEntityDestroy(runtime);

    expect(getRuntimeQueryEntities(runtime.world, [RuntimeFlags])).not.toContain(entity);
    expect(runtime.world.systems.update[entity]).toBeUndefined();
    expect(runtime.world.interaction.touchStartHandlers[entity]).toBeUndefined();
    expect(runtime.world.interaction.dragStartHandlers[entity]).toBeUndefined();
    expect(runtime.world.interaction.dragMoveHandlers[entity]).toBeUndefined();
    expect(runtime.world.interaction.dragEndHandlers[entity]).toBeUndefined();
    expect(runtime.world.interaction.touchBlockRules[entity]).toEqual([]);
    expect(runtime.world.interaction.overlapEnterRules[entity]).toEqual([]);
    expect(runtime.world.interaction.overlapExitRules[entity]).toEqual([]);
    expect(runtime.world.interaction.overlapWhileRules[entity]).toEqual([]);
    expect(runtime.world.interaction.overlapBooleanFlagRules[entity]).toEqual([]);
    expect(runtime.world.interaction.dragBooleanFlagRules[entity]).toEqual([]);
  });
});
