import {
  addComponent as addComponentV4,
  addEntity,
  createWorld,
  getRelationTargets,
  observe,
  onAdd,
  onRemove,
  query as queryV4,
  removeEntity,
} from "bitecs";
import {
  AmbientLight,
  Color,
  DirectionalLight,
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
import { attachSystemRegistry, runRuntimeEntityUpdate, runRuntimeFrameSystems } from "./systems";
import { attachCameraSync } from "./camera-sync";
import { attachCameraProjection } from "./camera-projection";
import {
  addRuntimeCleanup,
  attachRuntimeCleanupRegistry,
  disposeRuntime,
  isRuntimeDisposed,
} from "./cleanup";

const addComponent = (world: object, component: object, entity: number) =>
  addComponentV4(world as never, entity, component as never);
const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function createCoreRuntime(options: ThreeRuntimeOptions = {}): ThreeRuntime {
  const view = options.view ?? "default";
  const world = createWorld<{
    time: { delta: number; elapsed: number };
    input: {
      pointerPosition: Vector3;
      pointerDown: boolean;
      pointerPressed: boolean;
      pointerReleased: boolean;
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
      overlapQueueRules: Array<
        Array<{
          target: number;
          active: boolean;
          queueStore: { [index: number]: number };
          queueIndex: number;
          gateIndex?: number;
          gateStore?: { [index: number]: number };
          blockIndex?: number;
          blockStore?: { [index: number]: number };
        }>
      >;
      overlapEnterRules: Array<Array<{ target: number; active: boolean; callback: () => void }>>;
      overlapExitRules: Array<Array<{ target: number; active: boolean; callback: () => void }>>;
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
  }>({
    time: {
      delta: 0,
      elapsed: 0,
    },
    input: {
      pointerPosition: new Vector3(),
      pointerDown: false,
      pointerPressed: false,
      pointerReleased: false,
    },
    interaction: {
      touchStartHandlers: [],
      touchBlockRules: [],
      dragStartHandlers: [],
      dragMoveHandlers: [],
      dragEndHandlers: [],
      overlapQueueRules: [],
      overlapEnterRules: [],
      overlapExitRules: [],
      overlapBooleanFlagRules: [],
      dragBooleanFlagRules: [],
    },
  });
  const updatableQuery = defineQuery([Updatable, RuntimeFlags]);

  const container = document.createElement("div");
  const previousBodyMargin = document.body.style.margin;
  document.body.style.margin = "0";
  document.body.appendChild(container);

  const scene = new Scene();
  scene.background = new Color(options.background ?? "black");

  const ambientLight = new AmbientLight(0xffffff, 1.8);
  scene.add(ambientLight);

  const keyLight = new DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(4, 8, 6);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xffffff, 1.1);
  fillLight.position.set(-6, 4, -3);
  scene.add(fillLight);

  const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
  const cameraOffset = new Vector3();
  applyCameraPreset(camera, view, cameraOffset);

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  container.appendChild(renderer.domElement);

  const handleResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", handleResize);

  const timer = new Timer();
  timer.connect(document);

  const registry = {
    objects: new Map<number, Object3D>(),
    getObject3D(entity: number) {
      return registry.objects.get(entity);
    },
    registerObject3D(entity: number, object3D: Object3D) {
      registry.objects.set(entity, object3D);
    },
    unregisterObject3D(entity: number) {
      const object3D = registry.getObject3D(entity);
      if (object3D?.parent) {
        object3D.parent.remove(object3D);
      }
      registry.objects.delete(entity);
      return object3D;
    },
  };

  const attachObject3D = (entity: number) => {
    const object3D = registry.getObject3D(entity);
    if (!object3D) {
      return;
    }

    const [parentEntity] = [...getRelationTargets(world as never, entity, ChildOf as never)];
    const parentObject =
      parentEntity !== undefined ? registry.getObject3D(parentEntity) : undefined;
    const targetParent = parentObject ?? scene;

    if (object3D.parent && object3D.parent !== targetParent) {
      object3D.parent.remove(object3D);
    }
    if (object3D.parent !== targetParent) {
      targetParent.add(object3D);
    }
  };

  const stopAttachObserver = observe(
    world as never,
    onAdd(Transform as never),
    (entity: number) => {
      attachObject3D(entity);
    },
  );
  const stopDetachObserver = observe(
    world as never,
    onRemove(Transform as never),
    (entity: number) => {
      registry.unregisterObject3D(entity);
    },
  );

  const cameraEntity = addEntity(world);
  addComponent(world, PrimaryCamera, cameraEntity);
  addComponent(world, CameraFollow, cameraEntity);
  addComponent(world, CameraLookTarget, cameraEntity);
  addComponent(world, CameraBounds, cameraEntity);
  addComponent(world, Position, cameraEntity);
  addComponent(world, RuntimeFlags, cameraEntity);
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
    camera,
    renderer,
    registry,
    spatial: {},
    assets: {},
    start() {
      if (isRuntimeDisposed(runtime)) {
        return;
      }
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
        renderer.render(scene, camera);
      });
    },
    dispose() {
      disposeRuntime(runtime);
    },
  };

  attachRuntimeCleanupRegistry(runtime);
  attachSystemRegistry(runtime);
  attachCameraSync(runtime);
  attachCameraProjection(runtime);
  addRuntimeCleanup(runtime, () => {
    renderer.setAnimationLoop(null);
    timer.disconnect();
    window.removeEventListener("resize", handleResize);
    stopAttachObserver();
    stopDetachObserver();
    world.input.pointerDown = false;
    world.input.pointerPressed = false;
    world.input.pointerReleased = false;
    world.interaction.touchStartHandlers.length = 0;
    world.interaction.touchBlockRules.length = 0;
    world.interaction.dragStartHandlers.length = 0;
    world.interaction.dragMoveHandlers.length = 0;
    world.interaction.dragEndHandlers.length = 0;
    world.interaction.overlapQueueRules.length = 0;
    world.interaction.overlapEnterRules.length = 0;
    world.interaction.overlapExitRules.length = 0;
    world.interaction.overlapBooleanFlagRules.length = 0;
    world.interaction.dragBooleanFlagRules.length = 0;
    for (const entity of registry.objects.keys()) {
      registry.unregisterObject3D(entity);
    }
    scene.clear();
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
  const entity = addEntity(runtime.world as never);
  runtime.registry.registerObject3D(entity, object);
  if (parentEntity !== undefined) {
    addComponent(runtime.world, ChildOf(parentEntity), entity);
  }
  addComponent(runtime.world, Position, entity);
  addComponent(runtime.world, Rotation, entity);
  addComponent(runtime.world, Scale, entity);
  addComponent(runtime.world, RuntimeFlags, entity);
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
  addComponent(runtime.world, Transform, entity);
  return entity;
}

export function destroyRuntimeEntity(runtime: ThreeRuntime, entity: number): void {
  const descendants = [...collectDescendants(runtime.world, entity)];
  for (const child of descendants) {
    RuntimeFlags.alive[child] = 0;
    removeEntity(runtime.world as never, child);
  }
  RuntimeFlags.alive[entity] = 0;
  removeEntity(runtime.world as never, entity);
}

export function getRuntimeObject3D(runtime: ThreeRuntime, entity: number): Object3D | undefined {
  return runtime.registry.getObject3D(entity);
}

export function getPrimaryCameraEntity(runtime: ThreeRuntime): number {
  for (const entity of queryV4(runtime.world as never, [
    PrimaryCamera as never,
  ]) as readonly number[]) {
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
    case "isometric":
      offset.set(7, 7, 7);
      camera.position.copy(offset);
      camera.lookAt(0, 0, 0);
      break;
    default:
      offset.set(0, 1.5, 8);
      camera.position.copy(offset);
      camera.lookAt(0, 0, 0);
      break;
  }
}

function collectDescendants(world: object, entity: number, descendants = new Set<number>()) {
  for (const child of queryV4(world as never, [ChildOf(entity) as never]) as readonly number[]) {
    if (descendants.has(child)) {
      continue;
    }
    descendants.add(child);
    collectDescendants(world, child, descendants);
  }
  return descendants;
}
