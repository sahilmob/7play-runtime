import type { World } from "bitecs";
import type { Subject } from "rxjs";
import type {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Audio,
  AudioListener,
  Camera,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  Object3D,
} from "three";
import type { RuntimeFsmInstance, RuntimeFsmMachine } from "./fsm";
import type { RuntimeObservationRegistry } from "./observation";
import type { RuntimeEntityClaimRegistry } from "./claim";
import type { RuntimeStateSignalRegistry } from "./state-signals";

export type SoundControllerOptions = {
  detune?: number;
  loop?: boolean;
  paused?: boolean;
  speed?: number;
  volume?: number;
};

export type ThreeRuntimeSpaceProfile = "board2d" | "side2d" | "world3d";
export type SpatialAxis = "x" | "y" | "z";
export type ResolvedSpatialProfile = {
  name: ThreeRuntimeSpaceProfile;
  projection: "orthographic" | "perspective";
  cameraOffset: readonly [number, number, number];
  cameraUp: readonly [number, number, number];
  orthographicHeight?: number;
  rotationAxis: SpatialAxis;
  worldSpriteEuler: readonly [number, number, number];
};

export type CameraFollowBounds = {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  minZ?: number;
  maxZ?: number;
};

export type CameraFollowOptions = {
  bounds?: CameraFollowBounds;
};

export type ThreeRuntimeOptions = {
  background?: string;
  debug?: RuntimeDebugOptions;
  hud?: RuntimeHudOptions;
  space?: ThreeRuntimeSpaceProfile;
};

export type RuntimeHudJoystickOptions = {
  baseSrc?: string;
  size?: number;
  thumbSrc?: string;
};

export type RuntimeHudTutorialOptions = {
  delay?: number;
  frameHeight?: number;
  frameWidth?: number;
  initialDelay?: number;
  repeatDelay?: number;
  speed?: number;
  spriteSrc?: string;
};

export type RuntimeHudOptions = {
  joystick?: RuntimeHudJoystickOptions;
  tutorial?: RuntimeHudTutorialOptions;
};

export type RuntimeDebugOptions = {
  inspector?: boolean;
  overlaps?: boolean;
  overlapsVerbose?: boolean;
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

export type RuntimeCleanupRegistry = {
  cleanups: Array<() => void>;
  disposed: boolean;
};

export type RuntimeDestroyRegistry = {
  queued: Map<number, RuntimeDestroyMetadata | undefined>;
};

export type RuntimeDestroyMetadata = {
  destroyerId?: number;
};

export type RuntimeDestroyEvent = {
  entity: number;
  target: unknown;
  destroyerId: number | null;
};

export type RuntimeSystemRegistry = {
  frame: Array<{ priority: number; system: () => void }>;
  update: Array<(() => void) | undefined>;
};

export type RuntimeTransformChannel = {
  active: Array<number | undefined>;
  writer: Array<string | undefined>;
  x: Array<number | undefined>;
  y: Array<number | undefined>;
  z: Array<number | undefined>;
};

export type RuntimeTransformWriteRegistry = {
  movement: RuntimeTransformChannel;
  rotation: RuntimeTransformChannel;
};

export type RuntimeEntityStateMachineDefinition = {
  initial: string;
  states: Record<string, Record<string, string>>;
  context?: Record<string, unknown>;
};

export type RuntimeEntityStateMachine = RuntimeFsmMachine<
  Record<string, unknown>,
  string,
  { type: string; payload: Record<string, unknown> | undefined }
>;

export type RuntimeEntityStateMachineInstance = RuntimeFsmInstance<
  Record<string, unknown>,
  string,
  { type: string; payload: Record<string, unknown> | undefined }
>;

export type RuntimeEntityStateLifecycleContext = {
  entity: number;
  event: string | null;
  from: string | null;
  to: string;
};

export type RuntimeEntityStateChange = RuntimeEntityStateLifecycleContext;

export type RuntimeEntityStateChangeListener = (change: RuntimeEntityStateChange) => void;

export type RuntimeQueuedStateEvent = {
  entity: number;
  event: string;
  payload?: Record<string, unknown>;
};

export type RuntimeEntityStateLifecycleHooks = {
  onEnter?: (world: ThreeRuntimeWorld, context: RuntimeEntityStateLifecycleContext) => void;
  onExit?: (world: ThreeRuntimeWorld, context: RuntimeEntityStateLifecycleContext) => void;
};

export type RuntimeFsmRegistry = {
  definitions: RuntimeEntityStateMachine[];
  ids: Map<string, number>;
  instances: Array<RuntimeEntityStateMachineInstance | undefined>;
  machineIds: Array<number | undefined>;
  lifecycleHooks: Array<RuntimeEntityStateLifecycleHooks | undefined>;
  pendingRemoteEvents: RuntimeQueuedStateEvent[];
  transitionListeners: Array<Set<RuntimeEntityStateChangeListener> | undefined>;
};

export type RuntimeRepeatedRenderOwnerState = {
  seen: Set<string>;
};

export type RuntimeRepeatedRenderRegistry = {
  initialized: boolean;
  owners: Map<number, RuntimeRepeatedRenderOwnerState>;
};

export type RuntimeInstanceRegistry = {
  getOwnedEntity(owner: number, key: string): number | undefined;
  setOwnedEntity(owner: number, key: string, entity: number, templateKey?: string): void;
  deleteOwnedEntity(owner: number, key: string): void;
  deleteEntity(entity: number): void;
  clearOwner(owner: number): void;
  clear(): void;
};

export type RuntimeSpatial = {
  entitiesOverlap?(left: number, right: number): boolean;
};

export type RuntimeAssets = {
  audioListener?: AudioListener;
  hud?: RuntimeHudOptions;
  soundBuffers?: Record<string, AudioBuffer>;
  createSoundController?(soundName: string, options?: SoundControllerOptions): SoundController;
  loadSoundAssets?(urls: Record<string, string>): Promise<void>;
  modelAssets?: Record<string, { animations: AnimationClip[]; scene: Object3D }>;
  loadModelAssets?(urls: Record<string, string>): Promise<void>;
};

export type RuntimeAnimationPlayer = {
  actions: Map<string, AnimationAction>;
  currentClip?: string;
  mixer: AnimationMixer;
  root: Object3D;
};

export type RuntimeAnimationRegistry = {
  players: Map<number, RuntimeAnimationPlayer>;
};

export type RuntimeClock = {
  delta: number;
  elapsed: number;
};

export type RuntimeFrameEvent = {
  delta: number;
  elapsed: number;
};

export type RuntimePointerSnapshot = {
  screenX: number;
  screenY: number;
  down: boolean;
  pressed: boolean;
  released: boolean;
};

export type RuntimeKeyboardEventState = {
  type: string;
  key: string;
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
};

export type RuntimePointerInputEvent = {
  type: "pointerdown" | "pointermove" | "pointerup";
  current: RuntimePointerSnapshot;
  previous: RuntimePointerSnapshot;
  moved: boolean;
  downChanged: boolean;
  pressed: boolean;
  released: boolean;
  key: "";
  code: "";
  altKey: false;
  ctrlKey: false;
  metaKey: false;
  shiftKey: false;
  repeat: false;
};

export type RuntimeKeyboardInputEvent = RuntimeKeyboardEventState & {
  type: "keydown" | "keyup";
  current: null;
  previous: null;
  moved: false;
  downChanged: false;
  pressed: false;
  released: false;
};

export type RuntimeInputEvent = RuntimePointerInputEvent | RuntimeKeyboardInputEvent;

export type RuntimeMoveIntentState = {
  x: number;
  y: number;
  active: boolean;
};

export type RuntimeStreamRegistry = {
  destroy: Subject<RuntimeDestroyEvent>;
  frame: Subject<RuntimeFrameEvent>;
  input: Subject<RuntimeInputEvent>;
};

export type RuntimeInputState = {
  pointerPosition: Vector3;
  pointerScreenX: number;
  pointerScreenY: number;
  pointerDown: boolean;
  pointerPressed: boolean;
  pointerReleased: boolean;
  moveIntent: RuntimeMoveIntentState;
};

export type RuntimeMetadataRegistry = {
  pathDefinitions: RuntimePathDefinition[];
  pathIds: Map<string, number>;
  runtimeObjectIndexes: Array<number | undefined>;
  runtimeObjectSlots: Array<{ items: unknown[]; index: number } | undefined>;
  namedEntitySlots: Array<{ owner: Record<string, unknown>; key: string } | undefined>;
  entityNames: string[];
  stringValues: string[];
  stringIds: Map<string, number>;
};

export type RuntimePathPoint = {
  x: number;
  y: number;
  z: number;
};

export type RuntimePathSample = {
  x: number;
  y: number;
  z: number;
  heading: number;
  segment: number;
  distance: number;
  progress: number;
  completed: boolean;
};

export type RuntimePathDefinition = {
  points: RuntimePathPoint[];
  segmentLengths: number[];
  totalLength: number;
};

export type RuntimeDebugRegistry = {
  inspector: boolean;
  overlaps: boolean;
  overlapsVerbose: boolean;
  transformConflicts: boolean;
};

export type ThreeRuntimeWorldState = {
  time: RuntimeClock;
  input: RuntimeInputState;
  registry: RuntimeRegistry;
  assets: RuntimeAssets;
  spatial: RuntimeSpatial;
  cleanup: RuntimeCleanupRegistry;
  destroy: RuntimeDestroyRegistry;
  systems: RuntimeSystemRegistry;
  transformWrites: RuntimeTransformWriteRegistry;
  fsm: RuntimeFsmRegistry;
  stateSignals: RuntimeStateSignalRegistry;
  claims: RuntimeEntityClaimRegistry;
  observations: RuntimeObservationRegistry;
  instances: RuntimeInstanceRegistry;
  metadata: RuntimeMetadataRegistry;
  repeatedRender: RuntimeRepeatedRenderRegistry;
  animation: RuntimeAnimationRegistry;
  debug: RuntimeDebugRegistry;
  streams: RuntimeStreamRegistry;
};

export type ThreeRuntimeWorld = World<ThreeRuntimeWorldState>;

export type ThreeRuntime = {
  world: ThreeRuntimeWorld;
  space: ThreeRuntimeSpaceProfile;
  spatialProfile: ResolvedSpatialProfile;
  scene: Scene;
  overlayScene: Scene;
  camera: Camera;
  overlayCamera: OrthographicCamera;
  renderer: WebGLRenderer;
  start(): void;
  dispose(): void;
};
