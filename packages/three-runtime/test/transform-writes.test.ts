import { createWorld } from "bitecs";
import { describe, expect, it } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { Position, Rotation, RuntimeFlags, Transform } from "@/runtime/components/core";
import { createRuntimeEntityClaimRegistry } from "@/runtime/claim";
import { createRuntimeStateSignalRegistry } from "@/runtime/state-signals";
import {
  attachTransformWrites,
  stageRuntimeEntityMovement,
  stageRuntimeEntityRotation,
} from "@/runtime/transform-writes";
import type { ThreeRuntime, ThreeRuntimeWorldState } from "@/runtime/types";

function createTransformWriteTestWorld() {
  return createWorld<ThreeRuntimeWorldState>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: undefined as never,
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
    registry: undefined as never,
    assets: undefined as never,
    spatial: undefined as never,
    cleanup: undefined as never,
    destroy: undefined as never,
    systems: { frame: [], update: [] },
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
    repeatedRender: undefined as never,
    animation: undefined as never,
    debug: {
      inspector: false,
      overlaps: false,
      overlapsVerbose: false,
      transformConflicts: false,
    },
  });
}

function createTransformWriteTestRuntime(world = createTransformWriteTestWorld()): ThreeRuntime {
  return {
    world,
    space: "world3d",
    spatialProfile: undefined as never,
    scene: undefined as never,
    overlayScene: undefined as never,
    camera: undefined as never,
    overlayCamera: undefined as never,
    renderer: undefined as never,
    start() {},
    dispose() {},
  };
}

function createTransformWriteTestEntity(
  world: ReturnType<typeof createTransformWriteTestWorld>,
): number {
  const entity = addRuntimeEntity(world);
  addRuntimeComponent(world, RuntimeFlags, entity);
  addRuntimeComponent(world, Transform, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/transform-writes", () => {
  it("allows repeated writes from the same writer in one frame", () => {
    const world = createTransformWriteTestWorld();
    const entity = createTransformWriteTestEntity(world);

    stageRuntimeEntityMovement(world, entity, 1, 2, 3, "drag");
    expect(() => stageRuntimeEntityMovement(world, entity, 4, 5, 6, "drag")).not.toThrow();

    expect(world.transformWrites.movement.writer[entity]).toBe("drag");
    expect(world.transformWrites.movement.x[entity]).toBe(4);
    expect(world.transformWrites.movement.y[entity]).toBe(5);
    expect(world.transformWrites.movement.z[entity]).toBe(6);
  });

  it("throws on conflicting writers only when debug validation is enabled", () => {
    const world = createTransformWriteTestWorld();
    const entity = createTransformWriteTestEntity(world);

    stageRuntimeEntityMovement(world, entity, 1, 2, 3, "manual");
    expect(() => stageRuntimeEntityMovement(world, entity, 4, 5, 6, "drag")).not.toThrow();

    world.debug.transformConflicts = true;
    stageRuntimeEntityRotation(world, entity, 0, 0, 10, "pathFollow");
    expect(() => stageRuntimeEntityRotation(world, entity, 0, 0, 20, "controller")).toThrow(
      "rotation write conflict on entity",
    );
  });

  it("applies staged writes and clears frame-local markers", () => {
    const world = createTransformWriteTestWorld();
    const entity = createTransformWriteTestEntity(world);
    const runtime = createTransformWriteTestRuntime(world);
    attachTransformWrites(runtime);

    stageRuntimeEntityMovement(world, entity, 7, 8, 9, "manual");
    stageRuntimeEntityRotation(world, entity, 0, 0, 45, "manual");

    for (const frameSystem of world.systems.frame) {
      frameSystem.system();
    }

    expect(Position.x[entity]).toBe(7);
    expect(Position.y[entity]).toBe(8);
    expect(Position.z[entity]).toBe(9);
    expect(Rotation.z[entity]).toBe(45);
    expect(world.transformWrites.movement.active[entity]).toBe(0);
    expect(world.transformWrites.movement.writer[entity]).toBeUndefined();
    expect(world.transformWrites.rotation.active[entity]).toBe(0);
    expect(world.transformWrites.rotation.writer[entity]).toBeUndefined();
  });
});
