export type BuiltinSurfaceSpec = {
  allowedOptions: readonly string[];
  requiredOptions?: readonly string[];
  exclusiveOptions?: readonly string[];
  optionCategories?: Partial<Record<string, FunctionBodyArgCategory | "boolean" | "string">>;
};

export type BuiltinEventSpec = {
  targetArgs: number;
  callbackArgs: number;
};

export type FunctionBodyArgCategory =
  | "scalar"
  | "vector"
  | "boolean"
  | "string"
  | "sound"
  | "soundController"
  | "prefab"
  | "entity";

export type FunctionBodyArgExpectation =
  | FunctionBodyArgCategory
  | readonly FunctionBodyArgCategory[];

export type FunctionBodyHelperSpec = {
  args?: readonly FunctionBodyArgExpectation[];
  minArgs?: number;
  maxArgs?: number;
  returnCategory?: FunctionBodyArgCategory;
};

export const COMPONENT_SPECS = {
  animate: {
    allowedOptions: ["clip", "source", "fade"],
    requiredOptions: ["clip"],
    optionCategories: {
      clip: "string",
      source: "string",
      fade: "scalar",
    },
  },
  draggable: {
    allowedOptions: ["dragging"],
    optionCategories: {
      dragging: "boolean",
    },
  },
  joystick: {
    allowedOptions: ["speed", "moving"],
    requiredOptions: ["speed"],
    optionCategories: {
      speed: "scalar",
      moving: "boolean",
    },
  },
  droppable: {
    allowedOptions: [],
  },
  model: {
    allowedOptions: ["model"],
    requiredOptions: ["model"],
    optionCategories: {
      model: "string",
    },
  },
  tint: {
    allowedOptions: ["color"],
    requiredOptions: ["color"],
    optionCategories: {
      color: "string",
    },
  },
  pos: {
    allowedOptions: ["pos"],
    requiredOptions: ["pos"],
    optionCategories: {
      pos: "vector",
    },
  },
  rotate: {
    allowedOptions: ["rotation"],
    requiredOptions: ["rotation"],
    optionCategories: {
      rotation: "vector",
    },
  },
  scale: {
    allowedOptions: ["scalar", "vec3"],
    exclusiveOptions: ["scalar", "vec3"],
    optionCategories: {
      scalar: "scalar",
      vec3: "vector",
    },
  },
  visible: {
    allowedOptions: ["visible"],
    requiredOptions: ["visible"],
    optionCategories: {
      visible: "boolean",
    },
  },
} as const satisfies Record<string, BuiltinSurfaceSpec>;

export const COMPONENT_KEYS_LIST = Object.keys(COMPONENT_SPECS) as Array<
  keyof typeof COMPONENT_SPECS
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
  update: {
    targetArgs: 0,
    callbackArgs: 1,
  },
} as const satisfies Record<string, BuiltinEventSpec>;

export const EVENT_KEYS_LIST = Object.keys(EVENT_SPECS) as Array<keyof typeof EVENT_SPECS>;
export const EVENT_KEY_SET = new Set<string>(EVENT_KEYS_LIST);

export const ALLOWED_FUNCTION_BODY_CALLS = new Set([
  "log",
  "moveBy",
  "moveTo",
  "pauseSound",
  "playSoundOnce",
  "render",
  "resumeSound",
  "rotateBy",
  "setVolume",
  "soundController",
  "toggleSound",
  "vec2",
  "vec3",
]);

export const FUNCTION_BODY_HELPER_SPECS = {
  moveBy: {
    args: ["vector"],
  },
  moveTo: {
    args: ["vector"],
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
  render: {
    args: [["prefab", "entity"]],
    minArgs: 1,
    maxArgs: 2,
  },
} as const satisfies Record<string, FunctionBodyHelperSpec>;

export const SOUND_OPTION_SPECS = {
  loop: "boolean",
  detune: "scalar",
  paused: "boolean",
  volume: "scalar",
  speed: "scalar",
} as const satisfies Record<string, "boolean" | "scalar">;
