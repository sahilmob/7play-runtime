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

export const ENTITY_KEYS_LIST = [
  "events",
  "onUpdate",
  "components",
  "state",
  "fsm",
  "children",
] as const;

export const ENTITY_KEY_SET = new Set(ENTITY_KEYS_LIST);

export const ALLOWED_GLOBAL_IDENTIFIERS = new Set(["dt", "pointer"]);
