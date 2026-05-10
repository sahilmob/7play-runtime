import { Entity } from "@/generated/ast";

export type GenerationCtx = {
  entity: Entity;
  parentBinding: string;
  rootBinding: string;
};
