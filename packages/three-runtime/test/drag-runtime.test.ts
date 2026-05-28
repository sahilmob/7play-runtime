import { createWorld } from "bitecs";
import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { createRuntimeEntityClaimRegistry } from "@/runtime/claim";
import { RuntimeFlags, Position, Rotation, Scale, Transform } from "@/runtime/components/core";
import { Draggable, DragState } from "@/runtime/components/interaction";
import { attachDrag } from "@/runtime/drag";
import { createRuntimeInstanceRegistry } from "@/runtime/instances";
import { createRuntimeObservationRegistry } from "@/runtime/observation";
import { attachPointerInput } from "@/runtime/pointer-input";
import {
  createRuntimeStateSignalRegistry,
  subscribeRuntimeStateSignal,
} from "@/runtime/state-signals";
import { createRuntimeStreamRegistry } from "@/runtime/streams";
import { runRuntimeFrameSystems } from "@/runtime/systems";
import { runtimeCurrentStateSource } from "@/runtime/composition";
import type { ThreeRuntime, ThreeRuntimeWorldState } from "@/runtime/types";
import {
  attachRuntimeEntityStateMachine,
  registerRuntimeStateMachine,
  sendRuntimeEntityStateEvent,
} from "@/runtime/fsm/entity";

class FakeEventTarget {
  private listeners = new Map<string, Set<(event: PointerEventLike) => void>>();

  addEventListener(type: string, listener: (event: PointerEventLike) => void) {
    let listeners = this.listeners.get(type);
    if (!listeners) {
      listeners = new Set();
      this.listeners.set(type, listeners);
    }
    listeners.add(listener);
  }

  removeEventListener(type: string, listener: (event: PointerEventLike) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: PointerEventLike) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

type PointerEventLike = {
  buttons?: number;
  clientX: number;
  clientY: number;
  pointerId: number;
};

function createDragTestRuntime() {
  const objects = new Map<number, Mesh>();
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
      objects,
      getObject3D(entity) {
        return objects.get(entity);
      },
      registerObject3D(entity, object3D) {
        objects.set(entity, object3D as Mesh);
      },
      unregisterObject3D(entity) {
        const object3D = objects.get(entity);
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
    streams: createRuntimeStreamRegistry(),
  });
  world.instances = createRuntimeInstanceRegistry(world);

  const domElement = new FakeEventTarget() as FakeEventTarget & {
    getBoundingClientRect: () => { left: number; top: number; width: number; height: number };
    releasePointerCapture: (pointerId: number) => void;
    setPointerCapture: (pointerId: number) => void;
  };
  domElement.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 100,
    height: 100,
  });
  domElement.setPointerCapture = () => {};
  domElement.releasePointerCapture = () => {};

  const camera = new PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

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
      domElement,
    } as never,
    start() {},
    dispose() {},
  };

  return { domElement, runtime };
}

function createDraggableEntity(runtime: ThreeRuntime): number {
  const entity = addRuntimeEntity(runtime.world);
  addRuntimeComponent(runtime.world, RuntimeFlags, entity);
  addRuntimeComponent(runtime.world, Transform, entity);
  addRuntimeComponent(runtime.world, Position, entity);
  addRuntimeComponent(runtime.world, Rotation, entity);
  addRuntimeComponent(runtime.world, Scale, entity);
  addRuntimeComponent(runtime.world, Draggable, entity);
  addRuntimeComponent(runtime.world, DragState, entity);
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  Position.x[entity] = 0;
  Position.y[entity] = 0;
  Position.z[entity] = 0;
  Rotation.x[entity] = 0;
  Rotation.y[entity] = 0;
  Rotation.z[entity] = 0;
  Scale.x[entity] = 1;
  Scale.y[entity] = 1;
  Scale.z[entity] = 1;
  DragState.active[entity] = 0;
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  runtime.world.registry.registerObject3D(entity, mesh);
  return entity;
}

function runFrame(runtime: ThreeRuntime) {
  runRuntimeFrameSystems(runtime);
  runtime.world.input.pointerPressed = false;
  runtime.world.input.pointerReleased = false;
}

describe("three-runtime/drag-runtime", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("emits drag state changes on pointer press and release", () => {
    const fakeWindow = new FakeEventTarget();
    vi.stubGlobal("window", fakeWindow);

    const { runtime, domElement } = createDragTestRuntime();
    const entity = createDraggableEntity(runtime);
    const transitions: Array<[unknown, unknown]> = [];

    attachPointerInput(runtime);
    attachDrag(runtime);
    const unsubscribe = subscribeRuntimeStateSignal(
      runtime.world,
      "DragState.active",
      "dragging",
      entity,
      (next, prev) => {
        transitions.push([prev, next]);
      },
    );

    domElement.dispatch("pointerdown", {
      pointerId: 1,
      clientX: 50,
      clientY: 50,
      buttons: 1,
    });
    runFrame(runtime);

    fakeWindow.dispatch("pointerup", {
      pointerId: 1,
      clientX: 50,
      clientY: 50,
      buttons: 0,
    });
    runFrame(runtime);

    unsubscribe();

    expect(transitions).toEqual([
      [0, 1],
      [1, 0],
    ]);
  });

  it("releases drag state when pointer capture is lost without a clean pointerup", () => {
    const fakeWindow = new FakeEventTarget();
    vi.stubGlobal("window", fakeWindow);

    const { runtime, domElement } = createDragTestRuntime();
    const entity = createDraggableEntity(runtime);
    const transitions: Array<[unknown, unknown]> = [];

    attachPointerInput(runtime);
    attachDrag(runtime);
    const unsubscribe = subscribeRuntimeStateSignal(
      runtime.world,
      "DragState.active",
      "dragging",
      entity,
      (next, prev) => {
        transitions.push([prev, next]);
      },
    );

    domElement.dispatch("pointerdown", {
      pointerId: 1,
      clientX: 50,
      clientY: 50,
      buttons: 1,
    });
    runFrame(runtime);

    domElement.dispatch("lostpointercapture", {
      pointerId: 1,
      clientX: 50,
      clientY: 50,
      buttons: 0,
    });
    runFrame(runtime);

    unsubscribe();

    expect(transitions).toEqual([
      [0, 1],
      [1, 0],
    ]);
  });

  it("projects currentState sources to resolved state names", () => {
    const { runtime } = createDragTestRuntime();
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
});
