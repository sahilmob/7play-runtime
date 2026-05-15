import type { Entity } from "@/generated/ast";
import type { Lowered2DEntity, Lowered2DProgram } from "@/two-d/lowering/types";
import { toIdentifier } from "@/lib/helpers";

export const ROOT_BINDING = "root";

export type KaplayGenerationCtx = {
  entity: Entity;
  loweredEntity?: Lowered2DEntity;
  loweredProgram?: Lowered2DProgram;
  localBindings?: Map<string, string>;
  parentBinding: string;
  stateBinding?: string;
};

export function getStateBinding(entity: Entity): string {
  return entity.name ? `${toIdentifier(entity.name)}_state` : `${ROOT_BINDING}_state`;
}
