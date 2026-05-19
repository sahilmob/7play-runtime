import { ComponentKeys } from "@/runtime-types";

export const ROOT = "root";
export const PREFABS = "prefabs";
export const SPRITES = "sprites";
export const SOUNDS = "sounds";
export const TUTORIALS = "tutorials";
export const MODELS = "models";
export const CONFIG = "config";
export const SOURCEFILE = "playable.ts";

export const TOP_LEVEL_DECLARATION_IDENTIFIER_LIST = [
  ROOT,
  PREFABS,
  SPRITES,
  SOUNDS,
  TUTORIALS,
  MODELS,
  CONFIG,
] as const;

export const TOP_LEVEL_DECLARATION_IDENTIFIERS = new Set(TOP_LEVEL_DECLARATION_IDENTIFIER_LIST);

export const ENTITY_KEYS_LIST = ["events", "systems", "components", "state", "children"] as const;

export const ENTITY_KEY_SET = new Set(ENTITY_KEYS_LIST);

export const COMPONENT_KEYS_LIST = [
  "animate",
  "draggable",
  "joystick",
  "droppable",
  "model",
  "tint",
  "pos",
  "rotate",
  "scale",
  "visible",
] as const;

export const COMPONENT_KEY_SET = new Set(COMPONENT_KEYS_LIST);

export const COMPONENT_OPTION_KEYS: Record<ComponentKeys, readonly string[]> = {
  animate: ["clip", "source", "fade"],
  draggable: ["dragging"],
  joystick: ["speed", "moving"],
  droppable: [],
  model: ["model"],
  tint: ["color"],
  pos: ["pos"],
  rotate: ["rotation"],
  scale: ["scalar", "vec3"],
  visible: ["visible"],
};

export const REQUIRED_COMPONENT_OPTION_KEYS: Partial<Record<ComponentKeys, readonly string[]>> = {
  animate: ["clip"],
  joystick: ["speed"],
  model: ["model"],
  tint: ["color"],
  pos: ["pos"],
  rotate: ["rotation"],
  visible: ["visible"],
};
