import {
  addComponent,
  addEntity,
  createWorld,
  defineComponent,
  defineQuery,
  removeEntity,
  Types,
} from "bitecs";
import {
  AmbientLight,
  Color,
  DirectionalLight,
  PerspectiveCamera,
  Scene,
  Timer,
  WebGLRenderer,
  type Object3D,
} from "three";
import type { ThreeRuntime, ThreeRuntimeOptions, ThreeRuntimeViewPreset } from "./types";

export function createCoreRuntime(options: ThreeRuntimeOptions = {}): ThreeRuntime {
  const view = options.view ?? "default";
  const world = createWorld();
  const Transform = defineComponent();
  const RuntimeFlags = defineComponent({ alive: Types.ui8, visible: Types.ui8 });
  const Updatable = defineComponent();
  const runtimeQuery = defineQuery([Transform, RuntimeFlags]);
  const updatableQuery = defineQuery([Updatable, RuntimeFlags]);

  const container = document.createElement("div");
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
  applyCameraPreset(camera, view);

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  container.appendChild(renderer.domElement);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const timer = new Timer();
  timer.connect(document);
  let dt = 0;
  let time = 0;

  const registry = {
    objects: new Map<number, Object3D>(),
    getObject3D(entity: number) {
      return registry.objects.get(entity);
    },
    registerObject3D(entity: number, object3D: Object3D, parentEntity?: number) {
      registry.objects.set(entity, object3D);
      if (parentEntity !== undefined) {
        registry.getObject3D(parentEntity)?.add(object3D);
      } else {
        scene.add(object3D);
      }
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

  const updateHandlers: Array<(() => void) | undefined> = [];

  const runtime: ThreeRuntime = {
    world,
    view,
    Transform,
    RuntimeFlags,
    Updatable,
    scene,
    camera,
    renderer,
    registry,
    updateHandlers,
    createRuntimeEntity(object: Object3D, parentEntity?: number) {
      const entity = addEntity(world);
      addComponent(world, Transform, entity);
      addComponent(world, RuntimeFlags, entity);
      RuntimeFlags.alive[entity] = 1;
      RuntimeFlags.visible[entity] = 1;
      registry.registerObject3D(entity, object, parentEntity);
      return entity;
    },
    destroyEntity(entity: number) {
      registry.unregisterObject3D(entity);
      RuntimeFlags.alive[entity] = 0;
      removeEntity(world, entity);
    },
    object3D(entity: number) {
      return registry.getObject3D(entity);
    },
    start() {
      renderer.setAnimationLoop(() => {
        timer.update();
        dt = timer.getDelta();
        time = timer.getElapsed();
        for (const entity of updatableQuery(world)) {
          if (RuntimeFlags.alive[entity] !== 1) continue;
          updateHandlers[entity]?.();
        }
        for (const entity of runtimeQuery(world)) {
          const object = registry.getObject3D(entity);
          if (!object) continue;
          object.visible = RuntimeFlags.visible[entity] === 1;
        }
        renderer.render(scene, camera);
      });
    },
    get dt() {
      return dt;
    },
    get time() {
      return time;
    },
  };

  return runtime;
}

function applyCameraPreset(camera: PerspectiveCamera, view?: ThreeRuntimeViewPreset): void {
  switch (view) {
    case "isometric":
      camera.position.set(7, 7, 7);
      camera.lookAt(0, 0, 0);
      break;
    default:
      camera.position.set(0, 1.5, 8);
      camera.lookAt(0, 0, 0);
      break;
  }
}
