import { createWorld } from "bitecs";
import { Vector3, type Object3D } from "three";
import type {
  RuntimeAnimationRegistry,
  RuntimeAssets,
  RuntimeCleanupRegistry,
  RuntimeDebugRegistry,
  RuntimeDestroyRegistry,
  RuntimeFsmRegistry,
  RuntimeInputState,
  RuntimeMetadataRegistry,
  RuntimeRegistry,
  RuntimeRepeatedRenderRegistry,
  RuntimeSpatial,
  RuntimeTransformWriteRegistry,
  RuntimeTransformChannel,
  RuntimeSystemRegistry,
  ThreeRuntimeOptions,
  ThreeRuntimeWorld,
  ThreeRuntimeWorldState,
} from "./types";
import { createRuntimePipeRegistry, type RuntimePipeRegistry } from "./pipe";
import { createRuntimeObservationRegistry, type RuntimeObservationRegistry } from "./observation";
import { createRuntimeEntityClaimRegistry, type RuntimeEntityClaimRegistry } from "./claim";
import { createRuntimeStateSignalRegistry } from "./state-signals";

export function createRuntimeWorld(options: ThreeRuntimeOptions = {}): ThreeRuntimeWorld {
  const world = createWorld<ThreeRuntimeWorldState>({
    time: createRuntimeClock(),
    input: createRuntimeInputState(),
    registry: undefined as never,
    assets: undefined as never,
    spatial: undefined as never,
    cleanup: undefined as never,
    destroy: undefined as never,
    systems: undefined as never,
    transformWrites: undefined as never,
    fsm: undefined as never,
    stateSignals: undefined as never,
    claims: undefined as never,
    observations: undefined as never,
    pipes: undefined as never,
    instances: undefined as never,
    metadata: undefined as never,
    repeatedRender: undefined as never,
    animation: undefined as never,
    debug: undefined as never,
  }) as ThreeRuntimeWorld;

  world.registry = createRuntimeRegistry();
  world.assets = createRuntimeAssets(options);
  world.spatial = createRuntimeSpatial();
  world.cleanup = createRuntimeCleanupRegistry();
  world.destroy = createRuntimeDestroyRegistry();
  world.systems = createRuntimeSystemRegistry();
  world.transformWrites = createRuntimeTransformWriteRegistry();
  world.fsm = createRuntimeFsmRegistry();
  world.stateSignals = createRuntimeStateSignalRegistry();
  world.claims = createRuntimeClaimRegistry();
  world.observations = createRuntimeObservationOwnerRegistry();
  world.pipes = createRuntimePipeOwnerRegistry();
  world.metadata = createRuntimeMetadataRegistry();
  world.repeatedRender = createRuntimeRepeatedRenderRegistry();
  world.animation = createRuntimeAnimationRegistry();
  world.debug = createRuntimeDebugRegistry(options);

  return world;
}

function createRuntimeClock() {
  return {
    delta: 0,
    elapsed: 0,
  };
}

function createRuntimeInputState(): RuntimeInputState {
  return {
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
  };
}

function createRuntimeRegistry(): RuntimeRegistry {
  const objects = new Map<number, Object3D>();

  return {
    objects,
    getObject3D(entity: number) {
      return objects.get(entity);
    },
    registerObject3D(entity: number, object3D: Object3D) {
      objects.set(entity, object3D);
    },
    unregisterObject3D(entity: number) {
      const object3D = objects.get(entity);
      if (object3D?.parent) {
        object3D.parent.remove(object3D);
      }
      objects.delete(entity);
      return object3D;
    },
  };
}

function createRuntimeAssets(options: ThreeRuntimeOptions): RuntimeAssets {
  return {
    hud: options.hud,
  };
}

function createRuntimeSpatial(): RuntimeSpatial {
  return {};
}

function createRuntimeCleanupRegistry(): RuntimeCleanupRegistry {
  return {
    cleanups: [],
    disposed: false,
  };
}

function createRuntimeDestroyRegistry(): RuntimeDestroyRegistry {
  return {
    queued: new Set<number>(),
  };
}

function createRuntimeSystemRegistry(): RuntimeSystemRegistry {
  return {
    frame: [],
    update: [],
  };
}

function createRuntimeTransformChannel(): RuntimeTransformChannel {
  return {
    active: [],
    writer: [],
    x: [],
    y: [],
    z: [],
  };
}

function createRuntimeTransformWriteRegistry(): RuntimeTransformWriteRegistry {
  return {
    movement: createRuntimeTransformChannel(),
    rotation: createRuntimeTransformChannel(),
  };
}

function createRuntimeFsmRegistry(): RuntimeFsmRegistry {
  return {
    definitions: [],
    ids: new Map(),
    instances: [],
    machineIds: [],
    lifecycleHooks: [],
    transitionListeners: [],
  };
}

function createRuntimePipeOwnerRegistry(): RuntimePipeRegistry {
  return createRuntimePipeRegistry();
}

function createRuntimeObservationOwnerRegistry(): RuntimeObservationRegistry {
  return createRuntimeObservationRegistry();
}

function createRuntimeClaimRegistry(): RuntimeEntityClaimRegistry {
  return createRuntimeEntityClaimRegistry();
}

function createRuntimeMetadataRegistry(): RuntimeMetadataRegistry {
  return {
    pathDefinitions: [],
    pathIds: new Map(),
    runtimeObjectIndexes: [],
    runtimeObjectSlots: [],
    namedEntitySlots: [],
    entityNames: [],
    stringValues: [""],
    stringIds: new Map([["", 0]]),
  };
}

function createRuntimeRepeatedRenderRegistry(): RuntimeRepeatedRenderRegistry {
  return {
    initialized: false,
    owners: new Map(),
  };
}

function createRuntimeAnimationRegistry(): RuntimeAnimationRegistry {
  return {
    players: new Map(),
  };
}

function createRuntimeDebugRegistry(options: ThreeRuntimeOptions): RuntimeDebugRegistry {
  return {
    inspector: options.debug?.inspector === true,
    overlaps: options.debug?.overlaps === true,
    overlapsVerbose: options.debug?.overlapsVerbose === true,
    transformConflicts: false,
  };
}
