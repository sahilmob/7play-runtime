import { createWorld } from "bitecs";
import { describe, expect, it } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeFlags, Transform } from "@/runtime/components/core";
import { PathFollow } from "@/runtime/components/path";
import { stopRuntimePath } from "@/runtime/path-follow";
import {
  claimMovementAuthority,
  claimRotationAuthority,
  MOVEMENT_AUTHORITY_DRAG,
  MOVEMENT_AUTHORITY_MANUAL,
  MOVEMENT_AUTHORITY_PATH_FOLLOW,
  releaseMovementAuthority,
  releaseRotationAuthority,
  ROTATION_AUTHORITY_PATH_FOLLOW,
} from "@/runtime/transform-authority";
import type { ThreeRuntimeWorldState } from "@/runtime/types";

function createTestWorld() {
  return createWorld<ThreeRuntimeWorldState>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: undefined as never,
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
    registry: undefined as never,
    assets: undefined as never,
    spatial: undefined as never,
    cleanup: undefined as never,
    destroy: undefined as never,
    systems: { frame: [], update: [] },
    authority: {
      movement: { active: [], owner: [], x: [], y: [], z: [] },
      rotation: { active: [], owner: [], x: [], y: [], z: [] },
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
    debug: undefined as never,
  });
}

function createAliveEntity(world: ReturnType<typeof createTestWorld>): number {
  const entity = addRuntimeEntity(world);
  addRuntimeComponent(world, RuntimeFlags, entity);
  addRuntimeComponent(world, Transform, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/transform-authority", () => {
  it("allows same-frame takeover after releasing manual movement authority", () => {
    const world = createTestWorld();
    const entity = createAliveEntity(world);

    claimMovementAuthority(world, entity, MOVEMENT_AUTHORITY_MANUAL, 1, 2, 3);
    releaseMovementAuthority(world, entity, MOVEMENT_AUTHORITY_MANUAL);

    expect(() => {
      claimMovementAuthority(world, entity, MOVEMENT_AUTHORITY_DRAG, 4, 5, 6);
    }).not.toThrow();

    expect(world.authority.movement.owner[entity]).toBe(MOVEMENT_AUTHORITY_DRAG);
    expect(world.authority.movement.active[entity]).toBe(1);
    expect(world.authority.movement.x[entity]).toBe(4);
    expect(world.authority.movement.y[entity]).toBe(5);
    expect(world.authority.movement.z[entity]).toBe(6);
  });

  it("stopRuntimePath releases both path-follow authority channels immediately", () => {
    const world = createTestWorld();
    const entity = createAliveEntity(world);
    addRuntimeComponent(world, PathFollow, entity);
    PathFollow.active[entity] = 1;

    claimMovementAuthority(world, entity, MOVEMENT_AUTHORITY_PATH_FOLLOW, 3, 4, 0);
    claimRotationAuthority(world, entity, ROTATION_AUTHORITY_PATH_FOLLOW, 0, 0, 90);

    stopRuntimePath(world, entity);

    expect(PathFollow.active[entity]).toBe(0);
    expect(world.authority.movement.active[entity]).toBe(0);
    expect(world.authority.movement.owner[entity]).toBe(0);
    expect(world.authority.rotation.active[entity]).toBe(0);
    expect(world.authority.rotation.owner[entity]).toBe(0);
  });

  it("release helpers ignore non-owning callers", () => {
    const world = createTestWorld();
    const entity = createAliveEntity(world);

    claimMovementAuthority(world, entity, MOVEMENT_AUTHORITY_PATH_FOLLOW, 1, 0, 0);
    releaseMovementAuthority(world, entity, MOVEMENT_AUTHORITY_MANUAL);
    expect(world.authority.movement.owner[entity]).toBe(MOVEMENT_AUTHORITY_PATH_FOLLOW);
    expect(world.authority.movement.active[entity]).toBe(1);

    claimRotationAuthority(world, entity, ROTATION_AUTHORITY_PATH_FOLLOW, 0, 0, 45);
    releaseRotationAuthority(world, entity, MOVEMENT_AUTHORITY_MANUAL);
    expect(world.authority.rotation.owner[entity]).toBe(ROTATION_AUTHORITY_PATH_FOLLOW);
    expect(world.authority.rotation.active[entity]).toBe(1);
  });
});
