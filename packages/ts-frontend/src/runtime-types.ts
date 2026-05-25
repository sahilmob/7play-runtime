import {
  CONFIG,
  ENTITY_KEYS_LIST,
  MODELS,
  PREFABS,
  ROOT,
  SOUNDS,
  SPRITES,
  TOP_LEVEL_DECLARATION_IDENTIFIER_LIST,
  TUTORIALS,
} from "@/lib/constants";

declare global {
  const self: RuntimeEntityBinding;
  const world: RuntimeWorldBinding;
  const dt: number;
  function map<TItem, TResult>(
    source: readonly TItem[],
    mapper: (item: TItem, index: Scalar) => TResult,
  ): readonly TResult[];
  function collection<TItem>(
    target: unknown,
    options: CollectionOptions<TItem>,
  ): CollectionDescriptor;
  function log(value: unknown): void;
  function range(count: Scalar): readonly Scalar[];
  function ringPositions(
    center: Vector,
    radius: Scalar,
    count: Scalar,
    startAngle?: Scalar,
  ): readonly Vector[];
  function gridPositions(options: {
    origin: Vector;
    cols: Scalar;
    rows: Scalar;
    step: Vector;
  }): readonly Vector[];
  function raycast(options: {
    origin: Vector;
    direction: Vector;
    maxDistance?: Scalar;
  }): readonly RaycastHit[];
  function pathPosition(target: Entity): Vector;
  function pathHeading(target: Entity): Scalar;
  function pathSegment(target: Entity): Scalar;
  function pathActive(target: Entity): Bool;
  function pathComplete(target: Entity): Bool;
  function sendState(target: Entity, event: Str): Bool;
  function matchesState(target: Entity, state: Str): Bool;
  function moveBy(offset: Vector): void;
  function moveTo(position: Vector): void;
  function startPath(target: Entity, distance?: Scalar): void;
  function stopPath(target: Entity): void;
  function setText(value: Str): void;
  function rotateTo(amount: Scalar): void;
  function rotateBy(amount: Scalar): void;
  function setVolume(amount: Scalar): void;
  function pauseSound(controller: SoundControllerHandle): void;
  function resumeSound(controller: SoundControllerHandle): void;
  function toggleSound(controller: SoundControllerHandle): void;
  function soundController(sound: unknown, options?: SoundOptions): SoundControllerHandle;
  function playSoundOnce(sound: unknown, options?: SoundOptions): void;
  function render(target: unknown, overrides?: ComponentConfigMap): void;
  function whileOverlapping(target: unknown, callback: EventCallback): void;
  function isOverlapping(target: Entity): Bool;
  function destroy(target: Entity): void;
  function activate(target: Entity): void;
  function deactivate(target: Entity): void;

  function vec2(
    x: number,
    y: number,
  ): {
    readonly __kind: "vec2";
    readonly x: number;
    readonly y: number;
    readonly z: number;
  };
  function vec3(
    x: number,
    y: number,
    z: number,
  ): {
    readonly __kind: "vec3";
    readonly x: number;
    readonly y: number;
    readonly z: number;
  };

  function touchStart(callback: EventCallback): EventDescriptor<"touchStart">;
  function dragStart(callback: EventCallback): EventDescriptor<"dragStart">;
  function dragMove(callback: EventCallback): EventDescriptor<"dragMove">;
  function dragEnd(callback: EventCallback): EventDescriptor<"dragEnd">;
  function enter(target: unknown, callback: EventCallback): EventDescriptor<"enter">;
  function exit(target: unknown, callback: EventCallback): EventDescriptor<"exit">;
}

export const COMPONENT_OPTION_CATEGORIES = {
  animate: {
    clip: "string",
    source: "string",
    fade: "scalar",
  },
  draggable: {
    dragging: "boolean",
  },
  joystick: {
    speed: "scalar",
    moving: "boolean",
  },
  raycastable: {},
  droppable: {},
  model: {
    model: "string",
  },
  tint: {
    color: "string",
  },
  pos: {
    pos: "vector",
  },
  space: {
    screen: "boolean",
    zIndex: "scalar",
  },
  size: {
    width: "scalar",
    height: "scalar",
  },
  anchor: {
    x: "scalar",
    y: "scalar",
  },
  text: {
    value: "string",
    color: "string",
    fontSize: "scalar",
    align: "string",
  },
  follow: {
    target: "entity",
  },
  pathFollow: {
    points: "structured",
    speed: "scalar",
    loop: "boolean",
    orient: "string",
    offset: "vector",
  },
  sprite: {
    source: "string",
    align: "string",
    frameWidth: "scalar",
    frameHeight: "scalar",
    fps: "scalar",
  },
  rotate: {
    rotation: "vector",
  },
  scale: {
    scalar: "scalar",
    vec3: "vector",
  },
  visible: {
    visible: "boolean",
  },
} as const;

export const COMPONENT_KEYS_LIST = Object.keys(COMPONENT_OPTION_CATEGORIES) as Array<
  keyof typeof COMPONENT_OPTION_CATEGORIES
>;
export const COMPONENT_KEY_SET = new Set<string>(COMPONENT_KEYS_LIST);

export const EVENT_SPECS = {
  touchStart: {
    targetArgs: 0,
    callbackArgs: 1,
  },
  dragStart: {
    targetArgs: 0,
    callbackArgs: 1,
  },
  dragMove: {
    targetArgs: 0,
    callbackArgs: 1,
  },
  dragEnd: {
    targetArgs: 0,
    callbackArgs: 1,
  },
  enter: {
    targetArgs: 1,
    callbackArgs: 1,
  },
  exit: {
    targetArgs: 1,
    callbackArgs: 1,
  },
} as const;

export const EVENT_KEYS_LIST = Object.keys(EVENT_SPECS) as Array<keyof typeof EVENT_SPECS>;
export const EVENT_KEY_SET = new Set<string>(EVENT_KEYS_LIST);

export const GLOBAL_HELPER_SIGNATURES = {
  map: "function map<TItem, TResult>(source: readonly TItem[], mapper: (item: TItem, index: Scalar) => TResult): readonly TResult[]",
  collection:
    "function collection<TItem>(target: unknown, options: CollectionOptions<TItem>): CollectionDescriptor",
  range: "function range(count: Scalar): readonly Scalar[]",
  dragEnd: 'function dragEnd(callback: EventCallback): EventDescriptor<"dragEnd">',
  dragMove: 'function dragMove(callback: EventCallback): EventDescriptor<"dragMove">',
  dragStart: 'function dragStart(callback: EventCallback): EventDescriptor<"dragStart">',
  enter: 'function enter(target: unknown, callback: EventCallback): EventDescriptor<"enter">',
  exit: 'function exit(target: unknown, callback: EventCallback): EventDescriptor<"exit">',
  gridPositions:
    "function gridPositions(options: { origin: Vector; cols: Scalar; rows: Scalar; step: Vector }): readonly Vector[]",
  log: "function log(value: unknown): void",
  raycast:
    "function raycast(options: { origin: Vector; direction: Vector; maxDistance?: Scalar }): readonly RaycastHit[]",
  pathPosition: "function pathPosition(target: Entity): Vector",
  pathHeading: "function pathHeading(target: Entity): Scalar",
  pathSegment: "function pathSegment(target: Entity): Scalar",
  pathActive: "function pathActive(target: Entity): Bool",
  pathComplete: "function pathComplete(target: Entity): Bool",
  moveBy: "function moveBy(offset: Vector): void",
  moveTo: "function moveTo(position: Vector): void",
  startPath: "function startPath(target: Entity, distance?: Scalar): void",
  stopPath: "function stopPath(target: Entity): void",
  setText: "function setText(value: Str): void",
  rotateTo: "function rotateTo(amount: Scalar): void",
  pauseSound: "function pauseSound(controller: SoundControllerHandle): void",
  playSoundOnce: "function playSoundOnce(sound: unknown, options?: SoundOptions): void",
  destroy: "function destroy(target: Entity): void",
  activate: "function activate(target: Entity): void",
  deactivate: "function deactivate(target: Entity): void",
  render: "function render(target: unknown, overrides?: ComponentConfigMap): void",
  ringPositions:
    "function ringPositions(center: Vector, radius: Scalar, count: Scalar, startAngle?: Scalar): readonly Vector[]",
  resumeSound: "function resumeSound(controller: SoundControllerHandle): void",
  rotateBy: "function rotateBy(amount: Scalar): void",
  setVolume: "function setVolume(amount: Scalar): void",
  soundController:
    "function soundController(sound: unknown, options?: SoundOptions): SoundControllerHandle",
  toggleSound: "function toggleSound(controller: SoundControllerHandle): void",
  touchStart: 'function touchStart(callback: EventCallback): EventDescriptor<"touchStart">',
  vec2: 'function vec2(x: number, y: number): { readonly __kind: "vec2"; readonly x: number; readonly y: number; readonly z: number }',
  vec3: 'function vec3(x: number, y: number, z: number): { readonly __kind: "vec3"; readonly x: number; readonly y: number; readonly z: number }',
  isOverlapping: "function isOverlapping(target: Entity): Bool",
  whileOverlapping: "function whileOverlapping(target: unknown, callback: EventCallback): void",
} as const satisfies Record<string, string>;

export const GLOBAL_HELPER_NAMES = Object.keys(GLOBAL_HELPER_SIGNATURES) as Array<
  keyof typeof GLOBAL_HELPER_SIGNATURES
>;

export const ENTITY_FIELD_SCHEMA = {
  children: "entity-map",
  state: "state-map",
  components: "component-map",
  events: "event-map",
  onUpdate: "system-map",
} as const;

export const TOP_LEVEL_DECLARATIVE_SCHEMA = {
  [ROOT]: "entity",
  [PREFABS]: "entity-map",
  [SPRITES]: "raw",
  [SOUNDS]: "raw",
  [TUTORIALS]: "raw",
  [MODELS]: "raw",
  [CONFIG]: "raw",
} as const;

export type Scalar = number;
export type Bool = boolean;
export type Str = string;
export type Vector = ReturnType<typeof vec2> | ReturnType<typeof vec3>;
export type State = string | boolean | number | Vector | { [key: string]: State } | State[];
export type StateMap = Record<string, any>;
export type RaycastHit = {
  target: Entity;
  distance: Scalar;
  point: Vector;
  key?: Str;
  itemIndex: Scalar;
  template?: Str;
};
export type CollectionOptions<TItem = unknown> = {
  from: readonly TItem[];
};
export type CollectionDescriptor = {
  readonly __kind: "collection";
};
export type SoundControllerHandle = {
  readonly __kind: "soundController";
};
export type SoundOptions = {
  loop?: Bool;
  detune?: Scalar;
  paused?: Bool;
  volume?: Scalar;
  speed?: Scalar;
};

export type RuntimeEntityBinding = {
  state: Record<string, any>;
};

export type RuntimeCollectionBinding = {
  [index: number]: RuntimeEntityBinding;
  length: Scalar;
};

export type RuntimeWorldBinding = Record<string, any>;

export type System = (self: RuntimeEntityBinding, world: RuntimeWorldBinding) => unknown;
export type EventCallback = (self: RuntimeEntityBinding, world: RuntimeWorldBinding) => unknown;
export type EventDescriptor<Name extends string> = {
  readonly __event: Name;
};

export type Event =
  | EventDescriptor<"touchStart">
  | EventDescriptor<"dragStart">
  | EventDescriptor<"dragMove">
  | EventDescriptor<"dragEnd">
  | EventDescriptor<"enter">
  | EventDescriptor<"exit">;

export type StateMachineTransitionMap = Record<Str, Record<Str, Str>>;
export type StateMachineLifecycleMap = Record<Str, System>;
export type StateMachineConfig = {
  initial: Str;
  states: StateMachineTransitionMap;
  context?: StateMap;
  onEnter?: StateMachineLifecycleMap;
  onExit?: StateMachineLifecycleMap;
  onUpdate?: StateMachineLifecycleMap;
};

export type ComponentConfigMap = {
  animate?: {
    clip: Str;
    source?: Str;
    fade?: Scalar;
  };
  draggable?: {
    dragging?: Bool;
  };
  joystick?: {
    speed: Scalar;
    moving?: Bool;
  };
  raycastable?: Record<never, never>;
  droppable?: Record<never, never>;
  model?: {
    model: Str;
  };
  tint?: {
    color: Str;
  };
  pos?: {
    pos: Vector;
  };
  space?: {
    screen: Bool;
    zIndex?: Scalar;
  };
  size?: {
    width: Scalar;
    height: Scalar;
  };
  anchor?: {
    x?: Scalar;
    y?: Scalar;
  };
  text?: {
    value: Str;
    color?: Str;
    fontSize?: Scalar;
    align?: Str;
  };
  follow?: {
    target: Entity;
  };
  pathFollow?: {
    points: readonly Vector[];
    speed: Scalar;
    loop?: Bool;
    orient?: Str;
    offset?: Vector;
  };
  sprite?: {
    source: Str;
    align?: Str;
    frameWidth?: Scalar;
    frameHeight?: Scalar;
    fps?: Scalar;
  };
  rotate?: {
    rotation: Vector;
  };
  scale?:
    | {
        scalar: Scalar;
        vec3?: never;
      }
    | {
        vec3: Vector;
        scalar?: never;
      };
  visible?: {
    visible: Bool;
  };
};

export type Component = ComponentConfigMap[keyof ComponentConfigMap];

export type Entity = {
  events?: Record<string, Event>;
  onUpdate?: Record<string, System>;
  components?: ComponentConfigMap;
  state?: StateMap;
  fsm?: StateMachineConfig;
  children?: Record<string, Entity | CollectionDescriptor>;
};

export type PrefabMap = Record<string, Entity>;
export type SpriteMap = Record<string, Str>;
export type SoundMap = Record<string, Str>;
export type ModelMap = Record<string, Str>;
export type Tutorial = {
  name: Str;
  target?: Str;
  sprite?: Str;
  frameWidth?: Scalar;
  frameHeight?: Scalar;
  speed?: Scalar;
  initialDelay?: Scalar;
  repeatDelay?: Scalar;
  delay?: Scalar;
  anchorJoystick?: Bool;
  visible?: Bool;
};
export type TutorialList = readonly Tutorial[];
export type Config = {
  background?: Str;
  space?: Str;
  debug?: {
    overlaps?: Bool;
    overlapsVerbose?: Bool;
    inspector?: Bool;
  };
  camera?: {
    target?: Str;
    minX?: Scalar;
    maxX?: Scalar;
    minY?: Scalar;
    maxY?: Scalar;
    minZ?: Scalar;
    maxZ?: Scalar;
  };
  hud?: {
    joystick?: {
      base?: Str;
      thumb?: Str;
      size?: Scalar;
    };
    tutorial?: {
      sprite?: Str;
      frameWidth?: Scalar;
      frameHeight?: Scalar;
      speed?: Scalar;
      initialDelay?: Scalar;
      repeatDelay?: Scalar;
      delay?: Scalar;
    };
  };
};

export type TopLevelDeclarationValueMap = {
  [ROOT]: Entity;
  [PREFABS]: PrefabMap;
  [SPRITES]: SpriteMap;
  [SOUNDS]: SoundMap;
  [TUTORIALS]: TutorialList;
  [MODELS]: ModelMap;
  [CONFIG]: Config;
};

export type DeclarativeProgram = {
  [ROOT]: Entity;
} & Partial<Omit<TopLevelDeclarationValueMap, typeof ROOT>>;

export type TopLevelObjectNames = (typeof TOP_LEVEL_DECLARATION_IDENTIFIER_LIST)[number];
export type EntityKeys = (typeof ENTITY_KEYS_LIST)[number];
export type ComponentKeys = (typeof COMPONENT_KEYS_LIST)[number];
export type EventKeys = (typeof EVENT_KEYS_LIST)[number];
