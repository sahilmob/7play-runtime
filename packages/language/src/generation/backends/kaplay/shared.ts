import type { Entity } from "@/generated/ast";

export const ROOT_BINDING = "root";

export type KaplayGenerationCtx = {
  entity: Entity;
  localBindings?: Map<string, string>;
  parentBinding: string;
};
