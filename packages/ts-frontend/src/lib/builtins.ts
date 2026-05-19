export type BuiltinSurfaceSpec = {
  allowedOptions: readonly string[];
  requiredOptions?: readonly string[];
  exclusiveOptions?: readonly string[];
};

export type BuiltinEventSpec = {
  targetArgs: number;
  callbackArgs: number;
};

export const COMPONENT_SPECS = {
  animate: {
    allowedOptions: ["clip", "source", "fade"],
    requiredOptions: ["clip"],
  },
  draggable: {
    allowedOptions: ["dragging"],
  },
  joystick: {
    allowedOptions: ["speed", "moving"],
    requiredOptions: ["speed"],
  },
  droppable: {
    allowedOptions: [],
  },
  model: {
    allowedOptions: ["model"],
    requiredOptions: ["model"],
  },
  tint: {
    allowedOptions: ["color"],
    requiredOptions: ["color"],
  },
  pos: {
    allowedOptions: ["pos"],
    requiredOptions: ["pos"],
  },
  rotate: {
    allowedOptions: ["rotation"],
    requiredOptions: ["rotation"],
  },
  scale: {
    allowedOptions: ["scalar", "vec3"],
    exclusiveOptions: ["scalar", "vec3"],
  },
  visible: {
    allowedOptions: ["visible"],
    requiredOptions: ["visible"],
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
