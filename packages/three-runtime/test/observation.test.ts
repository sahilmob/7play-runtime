import { describe, expect, it } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeFlags } from "@/runtime/components/core";
import { destroyRuntimeEntity } from "@/runtime/core";
import {
  attachRuntimeEntityStateMachine,
  registerRuntimeStateMachine,
  sendRuntimeEntityStateEvent,
} from "@/runtime/fsm";
import {
  addRuntimeObservationCleanup,
  attachObservation,
  createRuntimeObservation,
  disposeRuntimeObservationScope,
  setRuntimeObservationTick,
} from "@/runtime/observation";
import type { ThreeRuntime } from "@/runtime/types";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { createRuntimeWorld } from "@/runtime/world";

function createTestRuntime(): ThreeRuntime {
  const world = createRuntimeWorld();
  world.instances = createRuntimeInstanceRegistry(world);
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

function createAliveEntity(runtime: ThreeRuntime): number {
  const entity = addRuntimeEntity(runtime.world);
  addRuntimeComponent(runtime.world, RuntimeFlags, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/observation", () => {
  it("disposes all registered cleanups when a scope is cancelled", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const calls: string[] = [];
    const observationId = createRuntimeObservation(runtime.world, {
      kind: "state",
      entity,
      state: "carrying",
    });

    addRuntimeObservationCleanup(runtime.world, observationId, () => {
      calls.push("first");
    });
    addRuntimeObservationCleanup(runtime.world, observationId, () => {
      calls.push("second");
    });

    disposeRuntimeObservationScope(runtime.world, {
      kind: "state",
      entity,
      state: "carrying",
    });

    expect(calls).toEqual(["second", "first"]);
    expect(runtime.world.observations.instances.has(observationId)).toBe(false);
  });

  it("cancels state-scoped observations after enter runs for the new state", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const calls: string[] = [];
    const machineId = registerRuntimeStateMachine(runtime.world, {
      initial: "idle",
      states: {
        idle: {
          START: "moving",
        },
        moving: {},
      },
    });

    attachRuntimeEntityStateMachine(runtime.world, entity, machineId, {
      onExit(world, context) {
        const observationId = createRuntimeObservation(world, {
          kind: "state",
          entity,
          state: context.from ?? "",
        });
        addRuntimeObservationCleanup(world, observationId, () => {
          calls.push(`cleanup:${context.from}`);
        });
      },
      onEnter(_world, context) {
        calls.push(`enter:${context.to}`);
      },
    });

    calls.length = 0;
    expect(sendRuntimeEntityStateEvent(runtime.world, entity, "START")).toBe(true);

    expect(calls).toEqual(["enter:moving", "cleanup:idle"]);
  });

  it("cancels entity-owned observations when the entity is destroyed", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const calls: string[] = [];
    const observationId = createRuntimeObservation(runtime.world, {
      kind: "event",
      entity,
      key: "shoot",
    });

    addRuntimeObservationCleanup(runtime.world, observationId, () => {
      calls.push("cleanup");
    });

    destroyRuntimeEntity(runtime, entity);

    expect(calls).toEqual(["cleanup"]);
    expect(runtime.world.observations.instances.has(observationId)).toBe(false);
  });

  it("ticks active observations through the shared observation frame system", () => {
    const runtime = createTestRuntime();
    const entity = createAliveEntity(runtime);
    const calls: string[] = [];
    attachObservation(runtime);

    const observationId = createRuntimeObservation(runtime.world, {
      kind: "state",
      entity,
      state: "carrying",
    });
    setRuntimeObservationTick(runtime.world, observationId, () => {
      calls.push("tick");
    });

    for (const frameSystem of runtime.world.systems.frame) {
      frameSystem.system();
    }

    expect(calls).toEqual(["tick"]);
  });
});
