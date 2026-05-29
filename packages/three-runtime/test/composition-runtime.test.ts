import { createWorld } from "bitecs";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { addRuntimeEntity } from "@/runtime/bitecs";
import { createRuntimeEntityClaimRegistry } from "@/runtime/claim";
import {
  runtimeConcatMapSource,
  runtimeCurrentStateSource,
  runtimeFrameSource,
  runtimeFromSource,
  runtimeShareLatestSource,
  runtimeTweenSource,
} from "@/runtime/composition";
import {
  attachRuntimeEntityStateMachine,
  registerRuntimeStateMachine,
  sendRuntimeEntityStateEvent,
} from "@/runtime/fsm/entity";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { createRuntimeObservationRegistry } from "@/runtime/observation";
import { createRuntimeStateSignalRegistry } from "@/runtime/state-signals";
import { createRuntimeStreamRegistry } from "@/runtime/streams";
import type { ThreeRuntime, ThreeRuntimeWorldState } from "@/runtime/types";

function createCompositionTestRuntime() {
  const world = createWorld<ThreeRuntimeWorldState>({
    time: { delta: 0, elapsed: 0 },
    input: {
      pointerPosition: new Vector3(),
      pointerScreenX: 0,
      pointerScreenY: 0,
      pointerDown: false,
      pointerPressed: false,
      pointerReleased: false,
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
      queued: new Map(),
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
      pendingRemoteEvents: [],
      transitionListeners: [],
    },
    stateSignals: createRuntimeStateSignalRegistry(),
    observations: createRuntimeObservationRegistry(),
    claims: createRuntimeEntityClaimRegistry(),
    instances: undefined as never,
    metadata: {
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
    streams: createRuntimeStreamRegistry(),
  });
  world.instances = createRuntimeInstanceRegistry(world);

  const camera = new PerspectiveCamera(50, 1, 0.1, 1000);
  const runtime: ThreeRuntime = {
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
    scene: new Scene(),
    overlayScene: new Scene(),
    camera,
    overlayCamera: camera as never,
    renderer: {
      domElement: {} as never,
    } as never,
    start() {},
    dispose() {},
  };

  return { runtime };
}

describe("three-runtime/composition-runtime", () => {
  it("projects currentState sources to resolved state names", () => {
    const { runtime } = createCompositionTestRuntime();
    const entity = addRuntimeEntity(runtime.world);
    const machineId = registerRuntimeStateMachine(runtime.world, {
      initial: "idle",
      states: {
        idle: {
          START: "moving",
        },
        moving: {},
      },
    });

    attachRuntimeEntityStateMachine(runtime.world, entity, machineId);
    const seen: string[] = [];
    const subscription = runtimeCurrentStateSource(runtime.world, entity).subscribe((state) => {
      seen.push(state);
    });

    sendRuntimeEntityStateEvent(runtime.world, entity, "START");
    subscription.unsubscribe();

    expect(seen).toEqual(["idle", "moving"]);
  });

  it("emits initial and frame-driven timing values from runtimeFrameSource", () => {
    const { runtime } = createCompositionTestRuntime();
    runtime.world.time.delta = 0;
    runtime.world.time.elapsed = 0;

    const seen: Array<{ delta: number; elapsed: number }> = [];
    const subscription = runtimeFrameSource(runtime.world).subscribe((frame) => {
      seen.push(frame);
    });

    runtime.world.time.delta = 0.016;
    runtime.world.time.elapsed = 1.25;
    runtime.world.streams.frame.next({
      delta: runtime.world.time.delta,
      elapsed: runtime.world.time.elapsed,
    });
    subscription.unsubscribe();

    expect(seen).toEqual([
      { delta: 0, elapsed: 0 },
      { delta: 0.016, elapsed: 1.25 },
    ]);
  });

  it("samples tween progress from the runtime frame stream", () => {
    const { runtime } = createCompositionTestRuntime();
    runtime.world.time.elapsed = 2;

    const seen: number[] = [];
    const subscription = runtimeTweenSource(runtime.world, {
      duration: 100,
      ease: "linear",
    }).subscribe((value) => {
      seen.push(value);
    });

    runtime.world.time.elapsed = 2.06;
    runtime.world.streams.frame.next({
      delta: 0.06,
      elapsed: runtime.world.time.elapsed,
    });
    runtime.world.time.elapsed = 2.1;
    runtime.world.streams.frame.next({
      delta: 0.04,
      elapsed: runtime.world.time.elapsed,
    });
    subscription.unsubscribe();

    expect(seen[0]).toBeCloseTo(0);
    expect(seen[1]).toBeCloseTo(0.6);
    expect(seen[2]).toBeCloseTo(1);
  });

  it("flattens from sources sequentially with runtimeConcatMapSource", () => {
    const seen: number[] = [];
    const subscription = runtimeConcatMapSource(runtimeFromSource([1, 2]), (value) =>
      runtimeFromSource([value, value + 10]),
    ).subscribe((value) => {
      seen.push(value);
    });

    subscription.unsubscribe();

    expect(seen).toEqual([1, 11, 2, 12]);
  });

  it("shares and replays the latest value with runtimeShareLatestSource", () => {
    const shared = runtimeShareLatestSource(runtimeFromSource([1, 2, 3]));
    const first: number[] = [];
    const second: number[] = [];

    const firstSubscription = shared.subscribe((value) => {
      first.push(value);
    });
    const secondSubscription = shared.subscribe((value) => {
      second.push(value);
    });

    firstSubscription.unsubscribe();
    secondSubscription.unsubscribe();

    expect(first).toEqual([1, 2, 3]);
    expect(second).toEqual([3]);
  });
});
