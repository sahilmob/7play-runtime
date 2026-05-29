export type FunctionBodyArgCategory =
  | "scalar"
  | "vector"
  | "boolean"
  | "string"
  | "sound"
  | "soundController"
  | "prefab"
  | "entity"
  | "runtimeObject"
  | "entityRef"
  | "raycastHit"
  | "raycastHits"
  | "pipeOperator"
  | "structured";

export type FunctionBodyArgExpectation =
  | FunctionBodyArgCategory
  | readonly FunctionBodyArgCategory[];

export type FunctionBodyHelperSpec = {
  args?: readonly FunctionBodyArgExpectation[];
  minArgs?: number;
  maxArgs?: number;
  returnCategory?: FunctionBodyArgCategory;
};

export const FUNCTION_BODY_HELPER_SPECS = {
  ringPositions: {
    args: ["vector", "scalar", "scalar", "scalar"],
    minArgs: 3,
    maxArgs: 4,
  },
  range: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  gridPositions: {
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  raycast: {
    args: ["structured"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "raycastHits",
  },
  query: {
    args: [["structured", "runtimeObject"]],
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "structured",
  },
  queryChanges: {
    args: [["structured", "runtimeObject"]],
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "structured",
  },
  destroyed: {
    args: [["structured", "entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  overlapChanges: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  overlap: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  combineLatest: {
    minArgs: 2,
    returnCategory: "structured",
  },
  map: {
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "structured",
  },
  filter: {
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  debounceTime: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  distinctUntilChanged: {
    minArgs: 0,
    maxArgs: 0,
    returnCategory: "structured",
  },
  fromEvent: {
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  tween: {
    args: ["structured"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "scalar",
  },
  hitsPointer: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "boolean",
  },
  timer: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "scalar",
  },
  interval: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "scalar",
  },
  spawn: {
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "entityRef",
  },
  claimEntity: {
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "boolean",
  },
  frame: {
    minArgs: 0,
    maxArgs: 0,
    returnCategory: "structured",
  },
  take: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "pipeOperator",
  },
  delay: {
    args: ["scalar"],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "pipeOperator",
  },
  tap: {
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "pipeOperator",
  },
  pathPosition: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "vector",
  },
  pathHeading: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "scalar",
  },
  pathSegment: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "scalar",
  },
  pathActive: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "boolean",
  },
  pathComplete: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "boolean",
  },
  transition: {
    args: ["string", "structured"],
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "boolean",
  },
  sendState: {
    args: [["entity", "runtimeObject", "entityRef"], "string", "structured"],
    minArgs: 2,
    maxArgs: 3,
    returnCategory: "boolean",
  },
  sendStateSync: {
    args: [["entity", "runtimeObject", "entityRef"], "string", "structured"],
    minArgs: 2,
    maxArgs: 3,
    returnCategory: "boolean",
  },
  currentState: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "string",
  },
  stateChanges: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "structured",
  },
  matchesState: {
    args: [["entity", "runtimeObject", "entityRef"], "string"],
    minArgs: 2,
    maxArgs: 2,
    returnCategory: "boolean",
  },
  moveBy: {
    args: ["vector"],
  },
  moveTo: {
    minArgs: 1,
    maxArgs: 2,
  },
  startPath: {
    args: [["entity", "runtimeObject", "entityRef"], "scalar"],
    minArgs: 1,
    maxArgs: 2,
  },
  stopPath: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
  },
  setText: {
    args: [["string", "scalar"]],
  },
  rotateTo: {
    args: ["scalar"],
  },
  rotateBy: {
    args: ["scalar"],
  },
  setVolume: {
    args: ["scalar"],
  },
  pauseSound: {
    args: ["soundController"],
  },
  resumeSound: {
    args: ["soundController"],
  },
  toggleSound: {
    args: ["soundController"],
  },
  soundController: {
    args: ["sound"],
    minArgs: 1,
    maxArgs: 2,
    returnCategory: "soundController",
  },
  playSoundOnce: {
    args: ["sound"],
    minArgs: 1,
    maxArgs: 2,
  },
  destroy: {
    args: [["entity", "runtimeObject", "entityRef"], "structured"],
    minArgs: 1,
    maxArgs: 2,
  },
  activate: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
  },
  deactivate: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
  },
  lerp: {
    args: ["scalar", "scalar", "scalar"],
    minArgs: 3,
    maxArgs: 3,
    returnCategory: "scalar",
  },
  lerpVec2: {
    args: ["vector", "vector", "scalar"],
    minArgs: 3,
    maxArgs: 3,
    returnCategory: "vector",
  },
  lerpVec3: {
    args: ["vector", "vector", "scalar"],
    minArgs: 3,
    maxArgs: 3,
    returnCategory: "vector",
  },
  render: {
    args: [["prefab", "entity"]],
    minArgs: 1,
    maxArgs: 2,
  },
  isOverlapping: {
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
    returnCategory: "boolean",
  },
} as const satisfies Record<string, FunctionBodyHelperSpec>;

const FUNCTION_BODY_HELPERS_WITHOUT_RICH_SPECS = ["log", "vec2", "vec3"] as const;

export const ALLOWED_FUNCTION_BODY_CALLS = new Set<string>([
  ...FUNCTION_BODY_HELPERS_WITHOUT_RICH_SPECS,
  ...Object.keys(FUNCTION_BODY_HELPER_SPECS),
]);

export const SOUND_OPTION_SPECS = {
  loop: "boolean",
  detune: "scalar",
  paused: "boolean",
  volume: "scalar",
  speed: "scalar",
} as const satisfies Record<string, "boolean" | "scalar">;
