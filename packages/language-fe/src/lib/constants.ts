import { Component, TopLevelDeclaration } from "@/types/runtime-types";

export const TOP_LEVEL_DECLARATIONS: Set<TopLevelDeclaration> = new Set([
  "audio",
  "sprites",
  "models",
  "entities",
  "systems",
  "prefabs",
] as const);

export const COMPONENTS: Set<Component> = new Set(["Position"]);
