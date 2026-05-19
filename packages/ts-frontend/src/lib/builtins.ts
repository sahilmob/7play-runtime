export type BuiltinSurfaceSpec = {
  allowedOptions: readonly string[];
  requiredOptions?: readonly string[];
  exclusiveOptions?: readonly string[];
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

export const SYSTEM_SPECS = {
  call: {
    allowedOptions: ["target", "args"],
    requiredOptions: ["target"],
  },
  if: {
    allowedOptions: ["condition", "then", "else"],
    requiredOptions: ["condition", "then"],
  },
  let: {
    allowedOptions: ["name", "value"],
    requiredOptions: ["name", "value"],
  },
  log: {
    allowedOptions: ["args"],
  },
  moveBy: {
    allowedOptions: ["by"],
    requiredOptions: ["by"],
  },
  moveTo: {
    allowedOptions: ["position"],
    requiredOptions: ["position"],
  },
  pauseSound: {
    allowedOptions: ["controller"],
    requiredOptions: ["controller"],
  },
  playSoundOnce: {
    allowedOptions: ["sound", "options"],
    requiredOptions: ["sound"],
  },
  render: {
    allowedOptions: ["prefab", "entity", "with"],
    exclusiveOptions: ["prefab", "entity"],
  },
  repeat: {
    allowedOptions: ["count", "local", "body"],
    requiredOptions: ["count", "body"],
  },
  repeatEach: {
    allowedOptions: ["item", "index", "source", "body"],
    requiredOptions: ["item", "source", "body"],
  },
  resumeSound: {
    allowedOptions: ["controller"],
    requiredOptions: ["controller"],
  },
  rotateBy: {
    allowedOptions: ["by"],
    requiredOptions: ["by"],
  },
  set: {
    allowedOptions: ["target", "value"],
    requiredOptions: ["target", "value"],
  },
  setVolume: {
    allowedOptions: ["value"],
    requiredOptions: ["value"],
  },
  soundController: {
    allowedOptions: ["sound", "options"],
    requiredOptions: ["sound"],
  },
  toggleSound: {
    allowedOptions: ["controller"],
    requiredOptions: ["controller"],
  },
  whileOverlapping: {
    allowedOptions: ["target", "body"],
    requiredOptions: ["target", "body"],
  },
} as const satisfies Record<string, BuiltinSurfaceSpec>;

export const SYSTEM_KEYS_LIST = Object.keys(SYSTEM_SPECS) as Array<keyof typeof SYSTEM_SPECS>;
export const SYSTEM_KEY_SET = new Set<string>(SYSTEM_KEYS_LIST);
