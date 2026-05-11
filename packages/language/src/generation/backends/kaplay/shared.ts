import type { Entity } from "@/generated/ast";
import { toIdentifier } from "@/lib/helpers";

export const ROOT_BINDING = "root";

export type KaplayGenerationCtx = {
  entity: Entity;
  localBindings?: Map<string, string>;
  parentBinding: string;
  stateBinding?: string;
};

export function getStateBinding(entity: Entity): string {
  return entity.name ? `${toIdentifier(entity.name)}_state` : `${ROOT_BINDING}_state`;
}
