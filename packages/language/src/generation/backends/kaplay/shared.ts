import type { Entity } from "@/generated/ast";

export type KaplayGenerationCtx = {
  entity: Entity;
  parentBinding: string;
  rootBinding: string;
};
