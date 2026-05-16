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

export type CameraFollowBounds = {
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
};

export type CameraFollowOptions = {
  bounds?: CameraFollowBounds;
};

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
  registerObject3D(entity: number, object3D: Object3D): void;
  unregisterObject3D(entity: number): Object3D | undefined;
};

export type RuntimeSystems = {
  frame: Array<() => void>;
  update: Array<(() => void) | undefined>;
  addFrame(system: () => void): void;
  setEntityUpdate(entity: number, handler: () => void): void;
  runEntityUpdate(entity: number): void;
};

export type RuntimeCameraRig = {
  entity: number;
};

export type RuntimeInput = {
  pointerPosition?: Vector3;
};

export type RuntimeSpatial = {
  entitiesOverlap?(left: number, right: number): boolean;
};

export type RuntimeAssets = {
  audioListener?: AudioListener;
  soundBuffers?: Record<string, AudioBuffer>;
  createSoundController?(soundName: string, options?: SoundControllerOptions): SoundController;
  loadSoundAssets?(urls: Record<string, string>): Promise<void>;
  modelAssets?: Record<string, { scene: Object3D }>;
  loadModelAssets?(urls: Record<string, string>): Promise<void>;
};

export type ThreeRuntime = {
  world: object;
  view: ThreeRuntimeViewPreset;
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  registry: RuntimeRegistry;
  systems: RuntimeSystems;
  cameraRig: RuntimeCameraRig;
  input: RuntimeInput;
  spatial: RuntimeSpatial;
  assets: RuntimeAssets;
  start(): void;
  readonly dt: number;
  readonly time: number;
};
