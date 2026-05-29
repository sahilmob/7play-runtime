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
  const $1: any;
  function map<TItem, TResult>(
    source: readonly TItem[],
    mapper: (item: TItem, index: Scalar) => TResult,
  ): readonly TResult[];
  function map<TValue, TResult>(source: TValue, mapper: (value: TValue) => TResult): TResult;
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
    filters?: {
      excludeClaimedIn?: Str;
    };
  }): readonly RaycastHit[];
  function query<TValue>(
    target: readonly TValue[],
    predicate?: (value: TValue) => Bool,
  ): ObservableValue<readonly TValue[]>;
  function query<TValue>(
    target: TValue,
    predicate?: (value: TValue) => Bool,
  ): ObservableValue<readonly TValue[]>;
  function queryChanges<TValue>(
    target: readonly TValue[],
    predicate?: (value: TValue) => Bool,
  ): ObservableValue<QueryChange<TValue>>;
  function queryChanges<TValue>(
    target: TValue,
    predicate?: (value: TValue) => Bool,
  ): ObservableValue<QueryChange<TValue>>;
  function destroyed<TValue>(target: readonly TValue[]): ObservableValue<DestroyEvent<TValue>>;
  function destroyed<TValue>(target: TValue): ObservableValue<DestroyEvent<TValue>>;
  function overlapChanges<TValue>(target: TValue): ObservableValue<QueryChange<TValue>>;
  function overlap<TValue>(target: TValue): ObservableValue<readonly TValue[]>;
  function combineLatest<TSources extends readonly unknown[]>(
    ...sources: TSources
  ): ObservableValue<{ [K in keyof TSources]: ObservedValue<TSources[K]> }>;
  function fromEvent(type: Str): ObservableValue<InputEventPayload>;
  function frame(): ObservableValue<Frame>;
  function tween(options: TweenOptions): ObservableValue<Scalar>;
  function hitsPointer(target: EntityRef): Bool;
  function timer(delayMs: Scalar): ObservableValue<Scalar>;
  function interval(delayMs: Scalar): ObservableValue<Scalar>;
  function filter<TValue>(predicate: (value: TValue) => Bool): ObservableOperator<TValue, TValue>;
  function map<TValue, TResult>(
    project: (value: TValue) => TResult,
  ): ObservableOperator<TValue, TResult>;
  function debounceTime<TValue>(delayMs: Scalar): ObservableOperator<TValue, TValue>;
  function distinctUntilChanged<TValue>(): ObservableOperator<TValue, TValue>;
  function take<TValue>(count: Scalar): ObservableOperator<TValue, TValue>;
  function delay<TValue>(milliseconds: Scalar): ObservableOperator<TValue, TValue>;
  function tap<TValue>(step: (value: TValue) => unknown): ObservableOperator<TValue, TValue>;
  function claimEntity(target: EntityRef, channel?: Str): Bool;
  function spawn(target: unknown, overrides?: SpawnOverrides): RuntimeEntityBinding;
  function pathPosition(target: EntityRef): Vector;
  function pathHeading(target: EntityRef): Scalar;
  function pathSegment(target: EntityRef): Scalar;
  function pathActive(target: EntityRef): Bool;
  function pathComplete(target: EntityRef): Bool;
  function transition(event: Str, payload?: StateMap): Bool;
  function sendState(target: EntityRef, event: Str, payload?: StateMap): Bool;
  function sendStateSync(target: EntityRef, event: Str, payload?: StateMap): Bool;
  function currentState(target: EntityRef): ObservableValue<Str>;
  function stateChanges(target: EntityRef): ObservableValue<StateChange>;
  function matchesState(target: EntityRef, state: Str): ObservableValue<Bool>;
  function moveBy(offset: Vector): void;
  function moveTo(position: Vector): void;
  function moveTo(target: EntityRef, position: Vector): void;
  function startPath(target: EntityRef, distance?: Scalar): void;
  function stopPath(target: EntityRef): void;
  function setText(value: Str | Scalar): void;
  function rotateTo(amount: Scalar): void;
  function rotateBy(amount: Scalar): void;
  function setVolume(amount: Scalar): void;
  function pauseSound(controller: SoundControllerHandle): void;
  function resumeSound(controller: SoundControllerHandle): void;
  function toggleSound(controller: SoundControllerHandle): void;
  function soundController(sound: unknown, options?: SoundOptions): SoundControllerHandle;
  function playSoundOnce(sound: unknown, options?: SoundOptions): void;
  function render(target: unknown, overrides?: ComponentConfigMap): void;
  function isOverlapping(target: EntityRef): Bool;
  function destroy(target: EntityRef, options?: DestroyOptions): void;
  function activate(target: EntityRef): void;
  function deactivate(target: EntityRef): void;
  function lerp(from: Scalar, to: Scalar, t: Scalar): Scalar;
  function lerpVec2(from: Vector, to: Vector, t: Scalar): Vector;
  function lerpVec3(from: Vector, to: Vector, t: Scalar): Vector;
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
}

export const COMPONENT_OPTION_CATEGORIES = {
  animate: {
    clip: "string",
    source: "string",
    fade: "scalar",
  },
  draggable: {
    dragging: "boolean",
    followPointer: "boolean",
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

export const GLOBAL_HELPER_SIGNATURES = {
  map: "function map<TItem, TResult>(source: readonly TItem[], mapper: (item: TItem, index: Scalar) => TResult): readonly TResult[]",
  collection:
    "function collection<TItem>(target: unknown, options: CollectionOptions<TItem>): CollectionDescriptor",
  range: "function range(count: Scalar): readonly Scalar[]",
  gridPositions:
    "function gridPositions(options: { origin: Vector; cols: Scalar; rows: Scalar; step: Vector }): readonly Vector[]",
  log: "function log(value: unknown): void",
  query:
    "function query<TValue>(target: readonly TValue[] | TValue, predicate?: (value: TValue) => Bool): readonly TValue[]",
  queryChanges:
    "function queryChanges<TValue>(target: readonly TValue[] | TValue, predicate?: (value: TValue) => Bool): QueryChange<TValue>",
  destroyed: "function destroyed<TValue>(target: readonly TValue[] | TValue): DestroyEvent<TValue>",
  overlapChanges: "function overlapChanges<TValue>(target: TValue): QueryChange<TValue>",
  overlap: "function overlap<TValue>(target: TValue): readonly TValue[]",
  fromEvent: "function fromEvent(type: Str): InputEventPayload",
  tween: "function tween(options: TweenOptions): ObservableValue<Scalar>",
  hitsPointer: "function hitsPointer(target: EntityRef): Bool",
  raycast:
    "function raycast(options: { origin: Vector; direction: Vector; maxDistance?: Scalar; filters?: { excludeClaimedIn?: Str } }): readonly RaycastHit[]",
  pathPosition: "function pathPosition(target: EntityRef): Vector",
  pathHeading: "function pathHeading(target: EntityRef): Scalar",
  pathSegment: "function pathSegment(target: EntityRef): Scalar",
  pathActive: "function pathActive(target: EntityRef): Bool",
  pathComplete: "function pathComplete(target: EntityRef): Bool",
  transition: "function transition(event: Str, payload?: StateMap): Bool",
  sendState: "function sendState(target: EntityRef, event: Str, payload?: StateMap): Bool",
  sendStateSync: "function sendStateSync(target: EntityRef, event: Str, payload?: StateMap): Bool",
  currentState: "function currentState(target: EntityRef): ObservableValue<Str>",
  stateChanges: "function stateChanges(target: EntityRef): ObservableValue<StateChange>",
  moveBy: "function moveBy(offset: Vector): void",
  moveTo:
    "function moveTo(position: Vector): void; function moveTo(target: EntityRef, position: Vector): void",
  startPath: "function startPath(target: EntityRef, distance?: Scalar): void",
  stopPath: "function stopPath(target: EntityRef): void",
  setText: "function setText(value: Str | Scalar): void",
  rotateTo: "function rotateTo(amount: Scalar): void",
  pauseSound: "function pauseSound(controller: SoundControllerHandle): void",
  playSoundOnce: "function playSoundOnce(sound: unknown, options?: SoundOptions): void",
  destroy: "function destroy(target: EntityRef, options?: DestroyOptions): void",
  activate: "function activate(target: EntityRef): void",
  deactivate: "function deactivate(target: EntityRef): void",
  lerp: "function lerp(from: Scalar, to: Scalar, t: Scalar): Scalar",
  lerpVec2: "function lerpVec2(from: Vector, to: Vector, t: Scalar): Vector",
  lerpVec3: "function lerpVec3(from: Vector, to: Vector, t: Scalar): Vector",
  render: "function render(target: unknown, overrides?: ComponentConfigMap): void",
  ringPositions:
    "function ringPositions(center: Vector, radius: Scalar, count: Scalar, startAngle?: Scalar): readonly Vector[]",
  resumeSound: "function resumeSound(controller: SoundControllerHandle): void",
  rotateBy: "function rotateBy(amount: Scalar): void",
  setVolume: "function setVolume(amount: Scalar): void",
  soundController:
    "function soundController(sound: unknown, options?: SoundOptions): SoundControllerHandle",
  toggleSound: "function toggleSound(controller: SoundControllerHandle): void",
  vec2: 'function vec2(x: number, y: number): { readonly __kind: "vec2"; readonly x: number; readonly y: number; readonly z: number }',
  vec3: 'function vec3(x: number, y: number, z: number): { readonly __kind: "vec3"; readonly x: number; readonly y: number; readonly z: number }',
  isOverlapping: "function isOverlapping(target: EntityRef): Bool",
} as const satisfies Record<string, string>;

export const GLOBAL_HELPER_NAMES = Object.keys(GLOBAL_HELPER_SIGNATURES) as Array<
  keyof typeof GLOBAL_HELPER_SIGNATURES
>;

export const ENTITY_FIELD_SCHEMA = {
  children: "entity-map",
  state: "state-map",
  components: "component-map",
  onStart: "system-map",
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
export type ObservableOperator<TInput, TOutput> = {
  readonly __observableOperatorInput?: TInput;
  readonly __observableOperatorOutput?: TOutput;
};
export type Frame = {
  delta: Scalar;
  elapsed: Scalar;
};
export type TweenEase =
  | "linear"
  | "easeIn"
  | "easeOut"
  | "easeInOut"
  | "circIn"
  | "circOut"
  | "circInOut"
  | "backIn"
  | "backOut"
  | "backInOut"
  | "anticipate";
export type TweenOptions = {
  duration: Scalar;
  ease?: TweenEase;
};
export type Observable<TValue> = {
  pipe<T1>(op1: ObservableOperator<TValue, T1>): ObservableValue<T1>;
  pipe<T1, T2>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
  ): ObservableValue<T2>;
  pipe<T1, T2, T3>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
  ): ObservableValue<T3>;
  pipe<T1, T2, T3, T4>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
  ): ObservableValue<T4>;
  pipe<T1, T2, T3, T4, T5>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
  ): ObservableValue<T5>;
  pipe<T1, T2, T3, T4, T5, T6>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
    op6: ObservableOperator<T5, T6>,
  ): ObservableValue<T6>;
  pipe<T1, T2, T3, T4, T5, T6, T7>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
    op6: ObservableOperator<T5, T6>,
    op7: ObservableOperator<T6, T7>,
  ): ObservableValue<T7>;
  pipe<T1, T2, T3, T4, T5, T6, T7, T8>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
    op6: ObservableOperator<T5, T6>,
    op7: ObservableOperator<T6, T7>,
    op8: ObservableOperator<T7, T8>,
  ): ObservableValue<T8>;
  pipe<T1, T2, T3, T4, T5, T6, T7, T8, T9>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
    op6: ObservableOperator<T5, T6>,
    op7: ObservableOperator<T6, T7>,
    op8: ObservableOperator<T7, T8>,
    op9: ObservableOperator<T8, T9>,
  ): ObservableValue<T9>;
  pipe<T1, T2, T3, T4, T5, T6, T7, T8, T9, T10>(
    op1: ObservableOperator<TValue, T1>,
    op2: ObservableOperator<T1, T2>,
    op3: ObservableOperator<T2, T3>,
    op4: ObservableOperator<T3, T4>,
    op5: ObservableOperator<T4, T5>,
    op6: ObservableOperator<T5, T6>,
    op7: ObservableOperator<T6, T7>,
    op8: ObservableOperator<T7, T8>,
    op9: ObservableOperator<T8, T9>,
    op10: ObservableOperator<T9, T10>,
  ): ObservableValue<T10>;
  subscribe(callback: (value: TValue) => unknown): void;
};
export type ObservableValue<TValue> = TValue & Observable<TValue>;
export type ObservedValue<TSource> = TSource extends Observable<infer TValue> ? TValue : TSource;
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
export type StateChange = {
  entity: Entity;
  event: Str | null;
  from: Str | null;
  to: Str;
};
export type QueryChange<TValue = unknown> = {
  current: readonly TValue[];
  added: readonly TValue[];
  removed: readonly TValue[];
};
export type DestroyOptions = {
  destroyerId?: EntityRef;
};
export type DestroyEvent<TValue = unknown> = {
  target: TValue;
  destroyerId: EntityRef | null;
};
export type PointerState = {
  screenX: Scalar;
  screenY: Scalar;
  down: Bool;
  pressed: Bool;
  released: Bool;
};
export type InputEventPayload = {
  type: Str;
  current: PointerState | null;
  previous: PointerState | null;
  moved: Bool;
  downChanged: Bool;
  pressed: Bool;
  released: Bool;
  key: Str;
  code: Str;
  altKey: Bool;
  ctrlKey: Bool;
  metaKey: Bool;
  shiftKey: Bool;
  repeat: Bool;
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

export type SpawnOverrides = {
  state?: StateMap;
  fsm?: {
    context?: StateMap;
  };
  follow?: BuiltinComponentConfigMap["follow"];
  pathFollow?: BuiltinComponentConfigMap["pathFollow"];
  pos?: BuiltinComponentConfigMap["pos"];
  rotate?: BuiltinComponentConfigMap["rotate"];
  scale?: BuiltinComponentConfigMap["scale"];
  text?: BuiltinComponentConfigMap["text"];
  tint?: BuiltinComponentConfigMap["tint"];
  visible?: BuiltinComponentConfigMap["visible"];
};

export type RuntimeEntityBinding = {
  parent: RuntimeEntityBinding | null;
  state: Record<string, any>;
  components: Record<string, Record<string, any>>;
  fsm: {
    context: Record<string, any>;
  };
};

export type EntityRef = Entity | RuntimeEntityBinding;

export type RuntimeCollectionBinding = {
  [index: number]: RuntimeEntityBinding;
  length: Scalar;
};

export type RuntimeWorldBinding = Record<string, any>;

export type System = (self: RuntimeEntityBinding, world: RuntimeWorldBinding) => unknown;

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

export type AuthoredDataComponentConfig = Record<string, unknown>;

export type BuiltinComponentConfigMap = {
  animate?: {
    clip: Str;
    source?: Str;
    fade?: Scalar;
  };
  draggable?: {
    dragging?: Bool;
    followPointer?: Bool;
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

export type ComponentConfigMap = BuiltinComponentConfigMap & {
  [name: string]:
    | AuthoredDataComponentConfig
    | BuiltinComponentConfigMap[keyof BuiltinComponentConfigMap]
    | undefined;
};

export type Component = ComponentConfigMap[keyof ComponentConfigMap];

export type Entity = {
  onStart?: Record<string, System>;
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
