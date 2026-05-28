import { describe, expect, it, vi } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeFlags } from "@/runtime/components/core";
import { claimRuntimeEntity } from "@/runtime/claim";
import { destroyRuntimeEntity } from "@/runtime/core";
import {
  attachRuntimeEntityStateMachine,
  registerRuntimeStateMachine,
  sendRuntimeEntityStateEvent,
} from "@/runtime/fsm";
import {
  addRuntimePipeCleanup,
  createRuntimePipe,
  disposeRuntimePipeScope,
  hasRuntimePipe,
  scheduleRuntimePipeAnimation,
  scheduleRuntimePipeDelay,
} from "@/runtime/pipe";
import { attachRuntimeStreams } from "@/runtime/streams";
import type { ThreeRuntime } from "@/runtime/types";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { createRuntimeWorld } from "@/runtime/world";

function createPipeTestRuntime(): ThreeRuntime {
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

function createPipeTestEntity(runtime: ThreeRuntime): number {
  const entity = addRuntimeEntity(runtime.world);
  addRuntimeComponent(runtime.world, RuntimeFlags, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  return entity;
}

describe("three-runtime/pipe", () => {
  it("disposes all registered cleanups when a scope is cancelled", () => {
    const runtime = createPipeTestRuntime();
    const entity = createPipeTestEntity(runtime);
    const calls: string[] = [];
    const pipeId = createRuntimePipe(runtime.world, {
      kind: "entity",
      entity,
    });

    addRuntimePipeCleanup(runtime.world, pipeId, () => {
      calls.push("first");
    });
    addRuntimePipeCleanup(runtime.world, pipeId, () => {
      calls.push("second");
    });

    disposeRuntimePipeScope(runtime.world, { kind: "entity", entity });

    expect(calls).toEqual(["second", "first"]);
    expect(hasRuntimePipe(runtime.world, pipeId)).toBe(false);
  });

  it("cancels state-scoped pipes after enter runs for the new state", () => {
    const runtime = createPipeTestRuntime();
    const entity = createPipeTestEntity(runtime);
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
        const pipeId = createRuntimePipe(world, {
          kind: "state",
          entity,
          state: context.from ?? "",
        });
        addRuntimePipeCleanup(world, pipeId, () => {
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

  it("cancels entity-owned pipes when the entity is destroyed", () => {
    const runtime = createPipeTestRuntime();
    const entity = createPipeTestEntity(runtime);
    const calls: string[] = [];
    const pipeId = createRuntimePipe(runtime.world, {
      kind: "event",
      entity,
      key: "shoot",
    });

    addRuntimePipeCleanup(runtime.world, pipeId, () => {
      calls.push("cleanup");
    });

    destroyRuntimeEntity(runtime, entity);

    expect(calls).toEqual(["cleanup"]);
    expect(hasRuntimePipe(runtime.world, pipeId)).toBe(false);
  });

  it("clears scheduled delays when a pipe scope is cancelled", () => {
    vi.useFakeTimers();
    try {
      const runtime = createPipeTestRuntime();
      const entity = createPipeTestEntity(runtime);
      const calls: string[] = [];
      const pipeId = createRuntimePipe(runtime.world, {
        kind: "entity",
        entity,
      });

      scheduleRuntimePipeDelay(runtime.world, pipeId, 50, () => {
        calls.push("delayed");
      });
      disposeRuntimePipeScope(runtime.world, { kind: "entity", entity });
      vi.advanceTimersByTime(60);

      expect(calls).toEqual([]);
      expect(hasRuntimePipe(runtime.world, pipeId)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ticks scheduled pipe animations and completes them", () => {
    const runtime = createPipeTestRuntime();
    const entity = createPipeTestEntity(runtime);
    const progress: number[] = [];
    const calls: string[] = [];
    attachRuntimeStreams(runtime);

    const pipeId = createRuntimePipe(runtime.world, {
      kind: "entity",
      entity,
    });

    scheduleRuntimePipeAnimation(
      runtime.world,
      pipeId,
      100,
      (value) => {
        progress.push(value);
      },
      () => {
        calls.push("done");
      },
    );

    runtime.world.time.delta = 0.05;
    for (const frameSystem of runtime.world.systems.frame) {
      frameSystem.system();
    }
    runtime.world.time.delta = 0.05;
    for (const frameSystem of runtime.world.systems.frame) {
      frameSystem.system();
    }

    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(1);
    expect(calls).toEqual(["done"]);
    expect(hasRuntimePipe(runtime.world, pipeId)).toBe(true);
  });

  it("claims entities exclusively per live pipe and releases them on cleanup", () => {
    const runtime = createPipeTestRuntime();
    const owner = createPipeTestEntity(runtime);
    const target = createPipeTestEntity(runtime);
    const firstPipe = createRuntimePipe(runtime.world, {
      kind: "entity",
      entity: owner,
    });
    const secondPipe = createRuntimePipe(runtime.world, {
      kind: "entity",
      entity: owner,
    });

    expect(claimRuntimeEntity(runtime.world, firstPipe, target, "projectile-impact")).toBe(true);
    expect(claimRuntimeEntity(runtime.world, secondPipe, target, "projectile-impact")).toBe(false);
    expect(claimRuntimeEntity(runtime.world, secondPipe, target, "pickup")).toBe(true);

    disposeRuntimePipeScope(runtime.world, { kind: "entity", entity: owner });

    const thirdPipe = createRuntimePipe(runtime.world, {
      kind: "entity",
      entity: owner,
    });
    expect(claimRuntimeEntity(runtime.world, thirdPipe, target, "projectile-impact")).toBe(true);
  });
});
