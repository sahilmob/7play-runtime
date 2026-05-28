import {
  AmbientLight,
  Camera,
  Color,
  DirectionalLight,
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  Timer,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import type { ThreeRuntime, ThreeRuntimeOptions } from "./types";
import { Position, Rotation, RuntimeFlags, Scale, Transform, Updatable } from "./components/core";
import { CameraBounds, CameraFollow, CameraLookTarget, PrimaryCamera } from "./components/camera";
import { ChildOf } from "./relations";
import { runRuntimeEntityUpdate, runRuntimeFrameSystems } from "./systems";
import { attachCameraSync } from "./camera-sync";
import { attachCameraProjection } from "./camera-projection";
import { addRuntimeCleanup, disposeRuntime, isRuntimeDisposed } from "./cleanup";
import {
  addRuntimeComponent,
  addRuntimeEntity,
  getRuntimeQueryEntities,
  getRuntimeRelationTargets,
  observeRuntimeOnAdd,
  observeRuntimeOnRemove,
  queryRuntime,
  removeRuntimeEntity,
} from "./bitecs";
import { createRuntimeInstanceRegistry } from "./instances";
import { resolveSpatialProfile } from "./spatial-profile";
import { attachRuntimeStreams, disposeRuntimeStreams } from "./streams";
import { createRuntimeWorld } from "./world";
import { clearRuntimeMoveIntent } from "./move-intent";
import { releaseRuntimeEntityClaims } from "./claim";
import { disposeAllRuntimeObservations, disposeRuntimeEntityObservations } from "./observation";
import { disposeRuntimeEntityStateSignals } from "./state-signals";
import { disposeRuntimeEntityStateChanges } from "./fsm/entity";
import { flushQueuedRuntimeEntityStateEvents } from "./fsm/entity";
import type { RuntimeDestroyMetadata } from "./types";

export function createCoreRuntime(options: ThreeRuntimeOptions = {}): ThreeRuntime {
  const spatialProfile = resolveSpatialProfile(options);
  const world = createRuntimeWorld(options);
  world.instances = createRuntimeInstanceRegistry(world);
  const updatableQuery = queryRuntime([Updatable, RuntimeFlags]);

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.inset = "0";
  container.style.overflow = "hidden";
  const previousBodyMargin = document.body.style.margin;
  document.body.style.margin = "0";
  document.body.appendChild(container);

  const scene = new Scene();
  scene.background = new Color(options.background ?? "black");
  const overlayScene = new Scene();

  const ambientLight = new AmbientLight(0xffffff, 1.8);
  scene.add(ambientLight);

  const keyLight = new DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(4, 8, 6);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xffffff, 1.1);
  fillLight.position.set(-6, 4, -3);
  scene.add(fillLight);

  const camera: Camera =
    spatialProfile.projection === "orthographic"
      ? new OrthographicCamera(-1, 1, 1, -1, 0.1, 1000)
      : new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
  const overlayCamera = new OrthographicCamera(
    0,
    window.innerWidth,
    window.innerHeight,
    0,
    0.1,
    1000,
  );
  overlayCamera.position.z = 10;
  const cameraOffset = new Vector3();
  applyCameraPreset(camera, spatialProfile, cameraOffset);

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.autoClear = false;
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  container.appendChild(renderer.domElement);

  const handleResize = () => {
    if (camera instanceof PerspectiveCamera) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    } else if (camera instanceof OrthographicCamera) {
      const aspect = window.innerWidth / window.innerHeight;
      const halfHeight = (spatialProfile.orthographicHeight ?? 18) / 2;
      const halfWidth = halfHeight * aspect;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
    }
    overlayCamera.left = 0;
    overlayCamera.right = window.innerWidth;
    overlayCamera.top = window.innerHeight;
    overlayCamera.bottom = 0;
    overlayCamera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", handleResize);
  handleResize();

  const timer = new Timer();
  timer.connect(document);

  const attachObject3D = (entity: number) => {
    const object3D = world.registry.getObject3D(entity);
    if (!object3D) {
      return;
    }

    const [parentEntity] = [...getRuntimeRelationTargets(world, entity, ChildOf)];
    const parentObject =
      parentEntity !== undefined ? world.registry.getObject3D(parentEntity) : undefined;
    const targetParent = parentObject ?? scene;

    if (object3D.parent && object3D.parent !== targetParent) {
      object3D.parent.remove(object3D);
    }
    if (object3D.parent !== targetParent) {
      targetParent.add(object3D);
    }
  };

  const stopAttachObserver = observeRuntimeOnAdd(world, Transform, (entity: number) => {
    attachObject3D(entity);
  });
  const stopDetachObserver = observeRuntimeOnRemove(world, Transform, (entity: number) => {
    world.registry.unregisterObject3D(entity);
  });

  const cameraEntity = addRuntimeEntity(world);
  addRuntimeComponent(world, PrimaryCamera, cameraEntity);
  addRuntimeComponent(world, CameraFollow, cameraEntity);
  addRuntimeComponent(world, CameraLookTarget, cameraEntity);
  addRuntimeComponent(world, CameraBounds, cameraEntity);
  addRuntimeComponent(world, Position, cameraEntity);
  addRuntimeComponent(world, RuntimeFlags, cameraEntity);
  CameraFollow.target[cameraEntity] = 0;
  CameraLookTarget.x[cameraEntity] = 0;
  CameraLookTarget.y[cameraEntity] = 0;
  CameraLookTarget.z[cameraEntity] = 0;
  CameraBounds.enabled[cameraEntity] = 0;
  CameraBounds.minX[cameraEntity] = 0;
  CameraBounds.maxX[cameraEntity] = 0;
  CameraBounds.minY[cameraEntity] = 0;
  CameraBounds.maxY[cameraEntity] = 0;
  CameraBounds.minZ[cameraEntity] = 0;
  CameraBounds.maxZ[cameraEntity] = 0;
  Position.x[cameraEntity] = camera.position.x;
  Position.y[cameraEntity] = camera.position.y;
  Position.z[cameraEntity] = camera.position.z;
  RuntimeFlags.alive[cameraEntity] = 1;
  RuntimeFlags.active[cameraEntity] = 1;
  RuntimeFlags.visible[cameraEntity] = 1;

  const runtime: ThreeRuntime = {
    world,
    space: spatialProfile.name,
    spatialProfile,
    scene,
    overlayScene,
    camera,
    overlayCamera,
    renderer,
    start() {
      if (isRuntimeDisposed(runtime)) {
        return;
      }
      timer.update();
      world.time.delta = 0;
      world.time.elapsed = timer.getElapsed();
      flushQueuedRuntimeEntityStateEvents(world);
      for (const entity of updatableQuery(world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        runRuntimeEntityUpdate(runtime, entity);
      }
      runRuntimeFrameSystems(runtime);
      flushQueuedRuntimeEntityDestroy(runtime);
      renderer.setAnimationLoop(() => {
        if (isRuntimeDisposed(runtime)) {
          return;
        }
        timer.update();
        world.time.delta = timer.getDelta();
        world.time.elapsed = timer.getElapsed();
        flushQueuedRuntimeEntityStateEvents(world);
        for (const entity of updatableQuery(world)) {
          if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
          runRuntimeEntityUpdate(runtime, entity);
        }
        runRuntimeFrameSystems(runtime);
        flushQueuedRuntimeEntityDestroy(runtime);
        world.input.pointerPressed = false;
        world.input.pointerReleased = false;
        renderer.clear();
        renderer.render(scene, camera);
        renderer.clearDepth();
        renderer.render(overlayScene, overlayCamera);
      });
    },
    dispose() {
      disposeRuntime(runtime);
    },
  };

  attachCameraSync(runtime);
  attachCameraProjection(runtime);
  attachRuntimeStreams(runtime);
  if (world.debug.inspector) {
    const debugApi = {
      runtime,
      world,
      entities: () =>
        Array.from(world.registry.objects.keys()).map((entity) => ({
          alive: RuntimeFlags.alive[entity] === 1,
          active: RuntimeFlags.active[entity] === 1,
          entity,
          name: world.metadata.entityNames[entity] || "",
        })),
      entity(input: number | string) {
        // TODO: Change data structure to avoid find
        const entity =
          typeof input === "number"
            ? input
            : Array.from(world.registry.objects.keys()).find(
                (candidate) => world.metadata.entityNames[candidate] === input,
              );
        if (entity === undefined) {
          return undefined;
        }
        return {
          entity,
          alive: RuntimeFlags.alive[entity] === 1,
          active: RuntimeFlags.active[entity] === 1,
          name: world.metadata.entityNames[entity] || "",
          position: {
            x: Position.x[entity] ?? 0,
            y: Position.y[entity] ?? 0,
            z: Position.z[entity] ?? 0,
          },
        };
      },
    };
    (globalThis as typeof globalThis & { __sevenPlayDebug?: unknown }).__sevenPlayDebug = debugApi;
    addRuntimeCleanup(runtime, () => {
      delete (globalThis as typeof globalThis & { __sevenPlayDebug?: unknown }).__sevenPlayDebug;
    });
  }
  addRuntimeCleanup(runtime, () => {
    disposeAllRuntimeObservations(world);
    disposeRuntimeStreams(world);
    renderer.setAnimationLoop(null);
    timer.disconnect();
    window.removeEventListener("resize", handleResize);
    stopAttachObserver();
    stopDetachObserver();
    world.input.pointerDown = false;
    world.input.pointerPressed = false;
    world.input.pointerReleased = false;
    clearRuntimeMoveIntent(world);
    runtime.world.instances.clear();
    for (const entity of world.registry.objects.keys()) {
      world.registry.unregisterObject3D(entity);
    }
    scene.clear();
    overlayScene.clear();
    renderer.dispose();
    renderer.forceContextLoss?.();
    container.remove();
    document.body.style.margin = previousBodyMargin;
  });

  return runtime;
}

export function createRuntimeEntity(
  runtime: ThreeRuntime,
  object: Object3D,
  parentEntity?: number,
): number {
  const entity = addRuntimeEntity(runtime.world);
  runtime.world.registry.registerObject3D(entity, object);
  if (parentEntity !== undefined) {
    addRuntimeComponent(runtime.world, ChildOf(parentEntity), entity);
  }
  addRuntimeComponent(runtime.world, Position, entity);
  addRuntimeComponent(runtime.world, Rotation, entity);
  addRuntimeComponent(runtime.world, Scale, entity);
  addRuntimeComponent(runtime.world, RuntimeFlags, entity);
  Position.x[entity] = 0;
  Position.y[entity] = 0;
  Position.z[entity] = 0;
  Rotation.x[entity] = 0;
  Rotation.y[entity] = 0;
  Rotation.z[entity] = 0;
  Scale.x[entity] = 1;
  Scale.y[entity] = 1;
  Scale.z[entity] = 1;
  RuntimeFlags.alive[entity] = 1;
  RuntimeFlags.active[entity] = 1;
  RuntimeFlags.visible[entity] = 1;
  addRuntimeComponent(runtime.world, Transform, entity);
  return entity;
}

export function activateRuntimeEntity(runtime: ThreeRuntime, entity: number): void {
  if (RuntimeFlags.alive[entity] !== 1) {
    return;
  }
  RuntimeFlags.active[entity] = 1;
}

export function deactivateRuntimeEntity(runtime: ThreeRuntime, entity: number): void {
  if (RuntimeFlags.alive[entity] !== 1) {
    return;
  }
  RuntimeFlags.active[entity] = 0;
}

export function destroyRuntimeEntity(
  runtime: ThreeRuntime,
  entity: number,
  metadata?: RuntimeDestroyMetadata,
): void {
  const descendants = [...collectDescendants(runtime.world, entity)];
  for (const child of descendants) {
    teardownRuntimeEntity(runtime, child, metadata);
  }
  teardownRuntimeEntity(runtime, entity, metadata);
}

export function queueRuntimeEntityDestroy(
  runtime: ThreeRuntime,
  entity: number,
  metadata?: RuntimeDestroyMetadata,
): void {
  if (RuntimeFlags.alive[entity] !== 1) {
    return;
  }
  runtime.world.destroy.queued.set(entity, metadata);
}

export function flushQueuedRuntimeEntityDestroy(runtime: ThreeRuntime): void {
  if (runtime.world.destroy.queued.size === 0) {
    return;
  }

  const queued = [...runtime.world.destroy.queued.entries()];
  runtime.world.destroy.queued.clear();

  for (const [entity, metadata] of queued) {
    if (RuntimeFlags.alive[entity] !== 1) {
      continue;
    }
    destroyRuntimeEntity(runtime, entity, metadata);
  }
}

export function getRuntimeObject3D(runtime: ThreeRuntime, entity: number): Object3D | undefined {
  return runtime.world.registry.getObject3D(entity);
}

export function getPrimaryCameraEntity(runtime: ThreeRuntime): number {
  for (const entity of getRuntimeQueryEntities(runtime.world, [PrimaryCamera])) {
    return entity;
  }
  throw new Error("Primary camera entity is missing.");
}

function applyCameraPreset(
  camera: Camera,
  spatialProfile: ThreeRuntime["spatialProfile"],
  offset: Vector3,
): void {
  camera.up.set(...spatialProfile.cameraUp);
  offset.set(...spatialProfile.cameraOffset);
  camera.position.copy(offset);
  camera.lookAt(0, 0, 0);
}

function collectDescendants(world: object, entity: number, descendants = new Set<number>()) {
  for (const child of getRuntimeQueryEntities(world, [ChildOf(entity)])) {
    if (descendants.has(child)) {
      continue;
    }
    descendants.add(child);
    collectDescendants(world, child, descendants);
  }
  return descendants;
}

function teardownRuntimeEntity(
  runtime: ThreeRuntime,
  entity: number,
  metadata?: RuntimeDestroyMetadata,
): void {
  runtime.world.destroy.queued.delete(entity);
  emitRuntimeDestroyEvent(runtime.world, entity, metadata);
  disposeRuntimeEntityObservations(runtime.world, entity);
  disposeRuntimeEntityStateSignals(runtime.world, entity);
  disposeRuntimeEntityStateChanges(runtime.world, entity);
  releaseRuntimeEntityClaims(runtime.world, entity);
  runtime.world.systems.update[entity] = undefined;
  runtime.world.repeatedRender.owners.delete(entity);
  if (runtime.world.fsm) {
    runtime.world.fsm.instances[entity] = undefined;
    runtime.world.fsm.machineIds[entity] = undefined;
    if (runtime.world.fsm.lifecycleHooks) {
      runtime.world.fsm.lifecycleHooks[entity] = undefined;
    }
  }
  runtime.world.instances.clearOwner(entity);
  runtime.world.instances.deleteEntity(entity);
  const runtimeObjectSlot = runtime.world.metadata.runtimeObjectSlots?.[entity];
  if (runtimeObjectSlot) {
    runtimeObjectSlot.items[runtimeObjectSlot.index] = null;
    runtime.world.metadata.runtimeObjectSlots[entity] = undefined;
  }
  if (runtime.world.metadata.runtimeObjectIndexes) {
    runtime.world.metadata.runtimeObjectIndexes[entity] = undefined;
  }
  const namedEntitySlot = runtime.world.metadata.namedEntitySlots?.[entity];
  if (namedEntitySlot) {
    namedEntitySlot.owner[namedEntitySlot.key] = null;
    runtime.world.metadata.namedEntitySlots[entity] = undefined;
  }
  runtime.world.registry.unregisterObject3D(entity);
  RuntimeFlags.alive[entity] = 0;
  RuntimeFlags.active[entity] = 0;
  RuntimeFlags.visible[entity] = 0;
  removeRuntimeEntity(runtime.world, entity);
}

function emitRuntimeDestroyEvent(
  world: ThreeRuntime["world"],
  entity: number,
  metadata?: RuntimeDestroyMetadata,
): void {
  const namedEntitySlot = world.metadata.namedEntitySlots?.[entity];
  const runtimeObjectSlot = world.metadata.runtimeObjectSlots?.[entity];
  const target =
    namedEntitySlot?.owner?.[namedEntitySlot.key] ??
    runtimeObjectSlot?.items?.[runtimeObjectSlot.index] ??
    entity;
  world.streams.destroy.next({
    entity,
    target,
    destroyerId: metadata?.destroyerId ?? null,
  });
}
