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
  sendState: {
    args: [["entity", "runtimeObject", "entityRef"], "string"],
    minArgs: 2,
    maxArgs: 2,
    returnCategory: "boolean",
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
    args: ["vector"],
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
    args: ["string"],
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
    args: [["entity", "runtimeObject", "entityRef"]],
    minArgs: 1,
    maxArgs: 1,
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
  render: {
    args: [["prefab", "entity"]],
    minArgs: 1,
    maxArgs: 2,
  },
  whileOverlapping: {
    args: ["entity"],
    minArgs: 2,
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
