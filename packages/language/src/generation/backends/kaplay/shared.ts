import type { Entity } from "@/generated/ast";

export type KaplayGenerationCtx = {
  entity: Entity;
  localBindings?: Map<string, string>;
  parentBinding: string;
  rootBinding: string;
};
