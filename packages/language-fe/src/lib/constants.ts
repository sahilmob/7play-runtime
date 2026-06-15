import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

export const ENTRY_FILE_NAME = "src/main.ts";
export const RUNTIME_TYPES_FILE_NAME = "src/types/runtime-types.ts";

export const TOP_LEVEL_DECLARATIONS: Set<TopLevelDeclaration> = new Set([
  "audio",
  "sprites",
  "models",
  "entities",
  "systems",
  "prefabs",
] as const);

export const COMPONENTS: Set<ComponentName> = new Set(["Position"]);

export const TOP_LEVEL_DECLARATIONS_STR = [...TOP_LEVEL_DECLARATIONS].join(", ");
export const COMPONENTS_STR = [...COMPONENTS].join(", ");
