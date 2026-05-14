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
  Audio,
  AudioListener,
  AudioLoader,
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  Mesh,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Timer,
  Vector2,
  WebGLRenderer,
  type Intersection,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";

export type SoundControllerOptions = {
  detune?: number;
  loop?: boolean;
  paused?: boolean;
  speed?: number;
  volume?: number;
};

export type ThreeRuntimeOptions = {
  background?: string;
};

export type SoundController = {
  audio: Audio;
  label: string;
  persisted: boolean;
  paused: boolean;
  volume: number;
  speed: number;
  time(): number;
  duration(): number;
  seek(seconds: number): void;
  setLabel(label: string, persist?: boolean): void;
};

export type ThreeRuntime = ReturnType<typeof createThreeRuntime>;

export function createThreeRuntime(options: ThreeRuntimeOptions = {}) {
  const world = createWorld();
  const Transform = defineComponent();
  const RuntimeFlags = defineComponent({ alive: Types.ui8, visible: Types.ui8 });
  const Updatable = defineComponent();
  const Touchable = defineComponent();
  const runtimeQuery = defineQuery([Transform, RuntimeFlags]);
  const updatableQuery = defineQuery([Updatable, RuntimeFlags]);
  const touchableQuery = defineQuery([Touchable, RuntimeFlags]);

  const container = document.createElement("div");
  document.body.style.margin = "0";
  document.body.appendChild(container);

  const scene = new Scene();
  scene.background = new Color(options.background ?? "black");
  BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  Mesh.prototype.raycast = acceleratedRaycast;

  const ambientLight = new AmbientLight(0xffffff, 1.8);
  scene.add(ambientLight);

  const keyLight = new DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(4, 8, 6);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xffffff, 1.1);
  fillLight.position.set(-6, 4, -3);
  scene.add(fillLight);

  const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.5, 8);
  camera.lookAt(0, 0, 0);

  const audioListener = new AudioListener();
  camera.add(audioListener);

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

  const raycaster = new Raycaster();
  raycaster.firstHitOnly = true;
  const pointer = new Vector2();
  const gltfLoader = new GLTFLoader();
  const audioLoader = new AudioLoader();
  const pendingAudioStarts = new Set<() => void>();

  const modelAssets: Record<string, { scene: Object3D }> = {};
  const soundBuffers: Record<string, AudioBuffer> = {};
  const leftOverlapBox = new Box3();
  const rightOverlapBox = new Box3();

  const runtimeRegistry = {
    objects: new Map<number, Object3D>(),
    getObject3D(entity: number) {
      return runtimeRegistry.objects.get(entity);
    },
    registerObject3D(entity: number, object3D: Object3D, parentEntity?: number) {
      runtimeRegistry.objects.set(entity, object3D);
      if (parentEntity !== undefined) {
        runtimeRegistry.getObject3D(parentEntity)?.add(object3D);
      } else {
        scene.add(object3D);
      }
    },
    unregisterObject3D(entity: number) {
      const object3D = runtimeRegistry.getObject3D(entity);
      if (object3D?.parent) {
        object3D.parent.remove(object3D);
      }
      runtimeRegistry.objects.delete(entity);
      return object3D;
    },
  };

  const updateHandlers: Array<(() => void) | undefined> = [];
  const touchHandlers: Array<((event: PointerEvent) => void) | undefined> = [];

  const object3D = (entity: number) => runtimeRegistry.getObject3D(entity);

  const prepareSpatialQueries = (object: Object3D) => {
    object.traverse((node: Object3D) => {
      const mesh = node as Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      mesh.geometry.computeBoundsTree?.();
    });
  };

  const createRuntimeEntity = (object: Object3D, parentEntity?: number) => {
    const entity = addEntity(world);
    addComponent(world, Transform, entity);
    addComponent(world, RuntimeFlags, entity);
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.visible[entity] = 1;
    prepareSpatialQueries(object);
    runtimeRegistry.registerObject3D(entity, object, parentEntity);
    return entity;
  };

  const destroyEntity = (entity: number) => {
    runtimeRegistry.unregisterObject3D(entity);
    RuntimeFlags.alive[entity] = 0;
    removeEntity(world, entity);
  };

  const syncRuntime = () => {
    for (const entity of runtimeQuery(world)) {
      const object = object3D(entity);
      if (!object) continue;
      object.visible = RuntimeFlags.visible[entity] === 1;
    }
  };

  const screenToNdc = (event: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    return new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };

  const eventHitsEntity = (event: PointerEvent, entity: number) => {
    const object = object3D(entity);
    if (!object || RuntimeFlags.visible[entity] !== 1) return false;
    pointer.copy(screenToNdc(event));
    raycaster.setFromCamera(pointer, camera);
    const hits: Intersection[] = raycaster.intersectObject(object, true);
    return hits.length > 0;
  };

  const flushPendingAudioStarts = () => {
    const pending = [...pendingAudioStarts];
    pendingAudioStarts.clear();
    for (const start of pending) {
      start();
    }
  };

  const unlockAudioContext = () => {
    if (audioListener.context.state === "running") {
      flushPendingAudioStarts();
      return;
    }

    void audioListener.context.resume().then(() => {
      flushPendingAudioStarts();
    });
  };

  renderer.domElement.addEventListener("pointerdown", (event: PointerEvent) => {
    unlockAudioContext();
    for (const entity of touchableQuery(world)) {
      if (RuntimeFlags.alive[entity] !== 1) continue;
      if (!eventHitsEntity(event, entity)) continue;
      touchHandlers[entity]?.(event);
    }
  });

  const entitiesOverlap = (left: number, right: number) => {
    const leftObject = object3D(left);
    const rightObject = object3D(right);
    if (
      !leftObject ||
      !rightObject ||
      RuntimeFlags.visible[left] !== 1 ||
      RuntimeFlags.visible[right] !== 1
    ) {
      return false;
    }

    leftObject.updateWorldMatrix(true, true);
    rightObject.updateWorldMatrix(true, true);
    leftOverlapBox.setFromObject(leftObject);
    rightOverlapBox.setFromObject(rightObject);
    return leftOverlapBox.intersectsBox(rightOverlapBox);
  };

  const createSoundController = (
    soundName: string,
    options: SoundControllerOptions = {},
  ): SoundController => {
    const buffer = soundBuffers[soundName];
    if (!buffer) {
      throw new Error(`Unknown sound: ${soundName}`);
    }

    const audio = new Audio(audioListener);
    audio.setBuffer(buffer);
    audio.setLoop(options.loop === true);
    audio.setVolume(Math.max(0, Math.min(1, options.volume ?? 1)));

    const initialSpeed = Math.max(
      0.01,
      (options.speed ?? 1) * Math.pow(2, (options.detune ?? 0) / 1200),
    );
    audio.setPlaybackRate?.(initialSpeed);

    const clampTime = (seconds: number) => {
      const duration = audio.buffer?.duration ?? 0;
      if (duration <= 0) return Math.max(0, seconds);
      return Math.max(0, Math.min(seconds, duration));
    };

    const controller: SoundController & {
      __paused: boolean;
      __speed: number;
      __offset: number;
      __startedAt: number;
      __currentTime(): number;
      __restartPlayback(): void;
    } = {
      audio,
      label: soundName,
      persisted: false,
      __paused: options.paused === true,
      __speed: initialSpeed,
      __offset: 0,
      __startedAt: 0,
      __currentTime() {
        if (controller.__paused || !audio.isPlaying) {
          return controller.__offset;
        }
        return clampTime(
          controller.__offset +
            (audio.context.currentTime - controller.__startedAt) * controller.__speed,
        );
      },
      __restartPlayback() {
        audio.stop?.();
        audio.offset = controller.__offset;
        const startPlayback = () => {
          audio.play();
          controller.__startedAt = audio.context.currentTime;
          controller.__paused = false;
        };

        if (audio.context.state !== "running") {
          pendingAudioStarts.add(startPlayback);
          return;
        }

        startPlayback();
      },
      get paused() {
        return controller.__paused;
      },
      set paused(value: boolean) {
        if (value === true) {
          controller.__offset = controller.__currentTime();
          audio.pause?.();
          controller.__paused = true;
        } else if (controller.__paused) {
          controller.__restartPlayback();
        }
      },
      get volume() {
        return audio.getVolume?.() ?? 1;
      },
      set volume(value: number) {
        audio.setVolume(Math.max(0, Math.min(1, value)));
      },
      get speed() {
        return controller.__speed;
      },
      set speed(value: number) {
        controller.__offset = controller.__currentTime();
        controller.__speed = Math.max(0.01, value);
        audio.setPlaybackRate?.(controller.__speed);
        if (!controller.__paused && audio.isPlaying) {
          controller.__restartPlayback();
        }
      },
      time() {
        return controller.__currentTime();
      },
      duration() {
        return audio.buffer?.duration ?? 0;
      },
      seek(seconds: number) {
        controller.__offset = clampTime(seconds);
        if (!controller.__paused && audio.isPlaying) {
          controller.__restartPlayback();
        }
      },
      setLabel(label: string, persist?: boolean) {
        controller.label = label;
        controller.persisted = persist === true;
      },
    };

    audio.onEnded = () => {
      if (audio.getLoop?.()) return;
      controller.__offset = 0;
      controller.__paused = true;
    };

    if (options.paused !== true) {
      controller.__restartPlayback();
    }

    return controller;
  };

  const loadModelAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        modelAssets[name] = (await gltfLoader.loadAsync(url)) as { scene: Object3D };
      }),
    );
  };

  const loadSoundAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        soundBuffers[name] = await audioLoader.loadAsync(url);
      }),
    );
  };

  const start = () => {
    renderer.setAnimationLoop(() => {
      timer.update();
      dt = timer.getDelta();
      time = timer.getElapsed();
      for (const entity of updatableQuery(world)) {
        if (RuntimeFlags.alive[entity] !== 1) continue;
        updateHandlers[entity]?.();
      }
      syncRuntime();
      renderer.render(scene, camera);
    });
  };

  return {
    world,
    Transform,
    RuntimeFlags,
    Updatable,
    Touchable,
    renderer,
    audioListener,
    modelAssets,
    soundBuffers,
    updateHandlers,
    touchHandlers,
    createRuntimeEntity,
    destroyEntity,
    object3D,
    entitiesOverlap,
    createSoundController,
    loadModelAssets,
    loadSoundAssets,
    start,
    get dt() {
      return dt;
    },
    get time() {
      return time;
    },
  };
}
