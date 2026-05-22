import { createWorld } from "bitecs";
import {
  AmbientLight,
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
import type { ThreeRuntime, ThreeRuntimeOptions, ThreeRuntimeViewPreset } from "./types";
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

export function createCoreRuntime(options: ThreeRuntimeOptions = {}): ThreeRuntime {
  const view = options.view ?? "default";
  const world = createWorld<{
    time: { delta: number; elapsed: number };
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
    interaction: {
      touchStartHandlers: Array<((event: PointerEvent) => void) | undefined>;
      touchBlockRules: Array<
        Array<{
          blockIndex: number;
          blockStore: { [index: number]: number };
        }>
      >;
      dragStartHandlers: Array<((event: PointerEvent) => void) | undefined>;
      dragMoveHandlers: Array<((event: PointerEvent) => void) | undefined>;
      dragEndHandlers: Array<((event: PointerEvent) => void) | undefined>;
      overlapEnterRules: Array<Array<{ target: number; active: boolean; callback: () => void }>>;
      overlapExitRules: Array<Array<{ target: number; active: boolean; callback: () => void }>>;
      overlapWhileRules: Array<Array<{ target: number; callback: () => void }>>;
      overlapBooleanFlagRules: Array<
        Array<{
          target: number;
          flagIndex: number;
          flagStore: { [index: number]: number };
          gateIndex?: number;
          gateStore?: { [index: number]: number };
        }>
      >;
      dragBooleanFlagRules: Array<
        Array<{
          flagIndex: number;
          flagStore: { [index: number]: number };
        }>
      >;
    };
    registry: ThreeRuntime["world"]["registry"];
    assets: ThreeRuntime["world"]["assets"];
    spatial: ThreeRuntime["world"]["spatial"];
    cleanup: ThreeRuntime["world"]["cleanup"];
    systems: ThreeRuntime["world"]["systems"];
    instances: ThreeRuntime["world"]["instances"];
    metadata: ThreeRuntime["world"]["metadata"];
    repeatedRender: ThreeRuntime["world"]["repeatedRender"];
    animation: ThreeRuntime["world"]["animation"];
    debug: ThreeRuntime["world"]["debug"];
  }>({
    time: {
      delta: 0,
      elapsed: 0,
    },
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
    registry: undefined as never,
    assets: undefined as never,
    spatial: undefined as never,
    cleanup: undefined as never,
    systems: undefined as never,
    instances: undefined as never,
    metadata: undefined as never,
    repeatedRender: undefined as never,
    animation: undefined as never,
    debug: undefined as never,
  }) as ThreeRuntime["world"];
  world.registry = {
    objects: new Map<number, Object3D>(),
    getObject3D(entity: number) {
      return world.registry.objects.get(entity);
    },
    registerObject3D(entity: number, object3D: Object3D) {
      world.registry.objects.set(entity, object3D);
    },
    unregisterObject3D(entity: number) {
      const object3D = world.registry.getObject3D(entity);
      if (object3D?.parent) {
        object3D.parent.remove(object3D);
      }
      world.registry.objects.delete(entity);
      return object3D;
    },
  };
  world.assets = {
    hud: options.hud,
  };
  world.spatial = {};
  world.cleanup = {
    cleanups: [],
    disposed: false,
  };
  world.systems = {
    frame: [],
    update: [],
  };
  world.instances = createRuntimeInstanceRegistry(world);
  world.metadata = {
    entityNames: [],
    stringValues: [""],
    stringIds: new Map([["", 0]]),
  };
  world.repeatedRender = {
    initialized: false,
    owners: new Map(),
  };
  world.animation = {
    players: new Map(),
  };
  world.debug = {
    inspector: options.debug?.inspector === true,
    overlaps: options.debug?.overlaps === true,
    overlapsVerbose: options.debug?.overlapsVerbose === true,
  };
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

  const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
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
  applyCameraPreset(camera, view, cameraOffset);

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.autoClear = false;
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  container.appendChild(renderer.domElement);

  const handleResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    overlayCamera.left = 0;
    overlayCamera.right = window.innerWidth;
    overlayCamera.top = window.innerHeight;
    overlayCamera.bottom = 0;
    overlayCamera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", handleResize);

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
  CameraBounds.minZ[cameraEntity] = 0;
  CameraBounds.maxZ[cameraEntity] = 0;
  Position.x[cameraEntity] = camera.position.x;
  Position.y[cameraEntity] = camera.position.y;
  Position.z[cameraEntity] = camera.position.z;
  RuntimeFlags.alive[cameraEntity] = 1;
  RuntimeFlags.visible[cameraEntity] = 1;

  const runtime: ThreeRuntime = {
    world,
    view,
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
      for (const entity of updatableQuery(world)) {
        if (RuntimeFlags.alive[entity] !== 1) continue;
        runRuntimeEntityUpdate(runtime, entity);
      }
      runRuntimeFrameSystems(runtime);
      renderer.setAnimationLoop(() => {
        if (isRuntimeDisposed(runtime)) {
          return;
        }
        timer.update();
        world.time.delta = timer.getDelta();
        world.time.elapsed = timer.getElapsed();
        for (const entity of updatableQuery(world)) {
          if (RuntimeFlags.alive[entity] !== 1) continue;
          runRuntimeEntityUpdate(runtime, entity);
        }
        runRuntimeFrameSystems(runtime);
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
  if (world.debug.inspector) {
    const debugApi = {
      runtime,
      world,
      entities: () =>
        Array.from(world.registry.objects.keys()).map((entity) => ({
          alive: RuntimeFlags.alive[entity] === 1,
          entity,
          name: world.metadata.entityNames[entity] || "",
        })),
      entity(input: number | string) {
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
          alive: RuntimeFlags.alive[entity] === 1,
          entity,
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
    renderer.setAnimationLoop(null);
    timer.disconnect();
    window.removeEventListener("resize", handleResize);
    stopAttachObserver();
    stopDetachObserver();
    world.input.pointerDown = false;
    world.input.pointerPressed = false;
    world.input.pointerReleased = false;
    world.input.moveX = 0;
    world.input.moveZ = 0;
    world.input.moveActive = false;
    world.interaction.touchStartHandlers.length = 0;
    world.interaction.touchBlockRules.length = 0;
    world.interaction.dragStartHandlers.length = 0;
    world.interaction.dragMoveHandlers.length = 0;
    world.interaction.dragEndHandlers.length = 0;
    world.interaction.overlapEnterRules.length = 0;
    world.interaction.overlapExitRules.length = 0;
    world.interaction.overlapWhileRules.length = 0;
    world.interaction.overlapBooleanFlagRules.length = 0;
    world.interaction.dragBooleanFlagRules.length = 0;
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
  RuntimeFlags.visible[entity] = 1;
  addRuntimeComponent(runtime.world, Transform, entity);
  return entity;
}

export function destroyRuntimeEntity(runtime: ThreeRuntime, entity: number): void {
  const descendants = [...collectDescendants(runtime.world, entity)];
  for (const child of descendants) {
    runtime.world.instances.deleteEntity(child);
    RuntimeFlags.alive[child] = 0;
    removeRuntimeEntity(runtime.world, child);
  }
  runtime.world.instances.clearOwner(entity);
  runtime.world.instances.deleteEntity(entity);
  RuntimeFlags.alive[entity] = 0;
  removeRuntimeEntity(runtime.world, entity);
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
  camera: PerspectiveCamera,
  view: ThreeRuntimeViewPreset | undefined,
  offset: Vector3,
): void {
  switch (view) {
    case "front":
      camera.up.set(0, 1, 0);
      offset.set(0, 0.6, 8.5);
      camera.position.copy(offset);
      camera.lookAt(0, 0.6, 0);
      break;
    case "topdown":
      camera.up.set(0, 0, 1);
      camera.fov = 60;
      camera.updateProjectionMatrix();
      offset.set(0, 16, -1.4);
      camera.position.copy(offset);
      camera.lookAt(0, 0, -1.4);
      break;
    case "isometric":
      camera.up.set(0, 1, 0);
      offset.set(7, 7, 7);
      camera.position.copy(offset);
      camera.lookAt(0, 0, 0);
      break;
    default:
      camera.up.set(0, 1, 0);
      offset.set(0, 1.5, 8);
      camera.position.copy(offset);
      camera.lookAt(0, 0, 0);
      break;
  }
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
