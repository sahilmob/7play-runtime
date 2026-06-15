import {
  COMPONENT_DEFINITIONS,
  TOP_LEVEL_DECLARATION_NAMES,
  type ComponentName,
} from "@/types/runtime-types";

export const ENTRY_FILE_NAME = "src/main.ts";
export const RUNTIME_TYPES_FILE_NAME = "src/types/runtime-types.ts";

export const COMPONENT_NAMES = Object.keys(COMPONENT_DEFINITIONS) as ComponentName[];

export const TOP_LEVEL_DECLARATIONS_STR = TOP_LEVEL_DECLARATION_NAMES.join(", ");
export const COMPONENTS_STR = COMPONENT_NAMES.join(", ");
