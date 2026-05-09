import { Entity } from "@/generated/ast.js";

export type GenerationCtx = {
  entity: Entity;
  parentBinding: string;
  rootBinding: string;
};
