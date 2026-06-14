import { TopLevelDeclarations } from "../types/runtime-types";

export const TOP_LEVEL_DECLARATIONS: Set<TopLevelDeclarations> = new Set([
  "audio",
  "sprites",
  "models",
  "entities",
  "systems",
  "prefabs",
] as const);
