import type { IComponent } from "bitecs";
import type {
  Audio,
  AudioListener,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  Object3D,
} from "three";

export type SoundControllerOptions = {
  detune?: number;
  loop?: boolean;
  paused?: boolean;
  speed?: number;
  volume?: number;
};

export type ThreeRuntimeViewPreset = "default" | "isometric";

export type ThreeRuntimeOptions = {
  background?: string;
  view?: ThreeRuntimeViewPreset;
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

export type RuntimeRegistry = {
  objects: Map<number, Object3D>;
  getObject3D(entity: number): Object3D | undefined;
  registerObject3D(entity: number, object3D: Object3D, parentEntity?: number): void;
  unregisterObject3D(entity: number): Object3D | undefined;
};

export type ThreeRuntime = {
  world: object;
  view: ThreeRuntimeViewPreset;
  Transform: IComponent;
  RuntimeFlags: IComponent & { alive: Uint8Array; visible: Uint8Array };
  Updatable: IComponent;
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  registry: RuntimeRegistry;
  updateHandlers: Array<(() => void) | undefined>;
  createRuntimeEntity(object: Object3D, parentEntity?: number): number;
  destroyEntity(entity: number): void;
  object3D(entity: number): Object3D | undefined;
  start(): void;
  readonly dt: number;
  readonly time: number;

  Touchable?: IComponent;
  touchHandlers?: Array<((event: PointerEvent) => void) | undefined>;

  Draggable?: IComponent;
  pointerPosition?: Vector3;
  dragStartHandlers?: Array<((event: PointerEvent) => void) | undefined>;
  dragMoveHandlers?: Array<((event: PointerEvent) => void) | undefined>;
  dragEndHandlers?: Array<((event: PointerEvent) => void) | undefined>;

  entitiesOverlap?(left: number, right: number): boolean;

  audioListener?: AudioListener;
  soundBuffers?: Record<string, AudioBuffer>;
  createSoundController?(soundName: string, options?: SoundControllerOptions): SoundController;
  loadSoundAssets?(urls: Record<string, string>): Promise<void>;

  modelAssets?: Record<string, { scene: Object3D }>;
  loadModelAssets?(urls: Record<string, string>): Promise<void>;
};
