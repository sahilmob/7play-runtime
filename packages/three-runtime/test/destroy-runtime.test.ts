import { createWorld } from "bitecs";
import { BoxGeometry, Mesh, MeshBasicMaterial, type Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { addRuntimeComponent, addRuntimeEntity, getRuntimeQueryEntities } from "@/runtime/bitecs";
import { OwnedInstance } from "@/runtime/components/instances";
import { Raycastable, RuntimeFlags, Transform, Updatable } from "@/runtime/components/core";
import {
  activateRuntimeEntity,
  deactivateRuntimeEntity,
  destroyRuntimeEntity,
  flushQueuedRuntimeEntityDestroy,
  queueRuntimeEntityDestroy,
} from "@/runtime/core";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { raycastRuntimeEntities } from "@/runtime/spatial";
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
  const objects = new Map<number, Object3D>();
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
      objects,
      getObject3D(entity) {
        return objects.get(entity);
      },
      registerObject3D(entity, object3D) {
        objects.set(entity, object3D as Mesh);
      },
      unregisterObject3D(entity) {
        const object3D = objects.get(entity);
        if (object3D?.parent) {
          object3D.parent.remove(object3D);
        }
        objects.delete(entity);
        return object3D;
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
  addRuntimeComponent(runtime.world, Updatable, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

function createRaycastableMeshEntity(
  runtime: ThreeRuntime,
  position: { x: number; y?: number; z: number },
): number {
  const entity = createAliveEntity(runtime);
  addRuntimeComponent(runtime.world, Raycastable, entity);
  const mesh = new Mesh(new BoxGeometry(0.6, 0.6, 0.6), new MeshBasicMaterial());
  mesh.position.set(position.x, position.y ?? 0, position.z);
  runtime.world.registry.registerObject3D(entity, mesh);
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

  it("detaches destroyed runtime objects from the registry and parent object", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const parent = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    const child = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    parent.add(child);
    runtime.world.registry.registerObject3D(entity, child);

    destroyRuntimeEntity(runtime, entity);

    expect(runtime.world.registry.getObject3D(entity)).toBeUndefined();
    expect(child.parent).toBeNull();
  });

  it("nulls destroyed collection slots in runtime metadata-backed containers", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const items = [{ entity }, { entity: -1 }];
    runtime.world.metadata.runtimeObjectIndexes[entity] = 0;
    runtime.world.metadata.runtimeObjectSlots[entity] = { items, index: 0 };

    destroyRuntimeEntity(runtime, entity);

    expect(items[0]).toBeNull();
    expect(runtime.world.metadata.runtimeObjectSlots[entity]).toBeUndefined();
    expect(runtime.world.metadata.runtimeObjectIndexes[entity]).toBeUndefined();
  });

  it("nulls destroyed named entity slots in runtime metadata-backed stores", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const owner: Record<string, unknown> = { runner: { entity } };
    runtime.world.metadata.namedEntitySlots[entity] = { owner, key: "runner" };

    destroyRuntimeEntity(runtime, entity);

    expect(owner.runner).toBeNull();
    expect(runtime.world.metadata.namedEntitySlots[entity]).toBeUndefined();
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

  it("returns nearest active, visible, raycastable hits with repeated-render metadata", () => {
    const runtime = createTestRuntime();
    const near = createRaycastableMeshEntity(runtime, { x: 0.4, z: 0 });
    const far = createRaycastableMeshEntity(runtime, { x: 1.4, z: 0 });
    const hidden = createRaycastableMeshEntity(runtime, { x: 0.8, z: 0.7 });
    RuntimeFlags.visible[hidden] = 0;

    addRuntimeComponent(runtime.world, OwnedInstance, near);
    runtime.world.instances.setOwnedEntity(0, "__render:render_0:12", near, "prefab:boardPixel");

    const hits = raycastRuntimeEntities(runtime, {
      origin: new Vector3(-1, 0, 0),
      direction: new Vector3(1, 0, 0),
    });

    expect(hits).toHaveLength(2);
    expect(hits[0]?.target).toBe(near);
    expect(hits[0]?.itemIndex).toBe(12);
    expect(hits[0]?.template).toBe("prefab:boardPixel");
    expect(hits[0]?.distance).toBeLessThan(hits[1]?.distance ?? 0);
    expect(hits[1]?.target).toBe(far);
  });

  it("returns collection item indexes for collection-backed raycast targets", () => {
    const runtime = createTestRuntime();
    const entity = createRaycastableMeshEntity(runtime, { x: 0.4, z: 0 });
    runtime.world.metadata.runtimeObjectIndexes[entity] = 6;

    const hits = raycastRuntimeEntities(runtime, {
      origin: new Vector3(-1, 0, 0),
      direction: new Vector3(1, 0, 0),
    });

    expect(hits[0]?.target).toBe(entity);
    expect(hits[0]?.itemIndex).toBe(6);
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
