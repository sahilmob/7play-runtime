import type { Entity } from "@/generated/ast";
import { toIdentifier } from "@/lib/helpers";

export const APP_BINDING = "app";
export const CANVAS_BINDING = "canvas";
export const ROOT_BINDING = "root";
export const CAMERA_BINDING = "__camera";
export const DT_BINDING = "__dt";
export const TIME_BINDING = "__time";
export const MODEL_ASSET_BINDING = "__modelAssets";
export const SOUND_ASSET_BINDING = "__soundAssets";
export const SOUND_CONTROLLERS_BINDING = "__soundControllers";
export const MASTER_VOLUME_BINDING = "__masterVolume";

export type PlayCanvasHelperId = "sound-runtime" | "touch-raycast" | "overlap";

export type PlayCanvasGenerationCtx = {
  entity: Entity;
  parentBinding: string;
  localBindings: Map<string, string>;
  helperRegistry: Set<PlayCanvasHelperId>;
};

export function getEntityBinding(entity: Entity): string {
  return entity.name ? toIdentifier(entity.name) : ROOT_BINDING;
}

export function getStateBinding(entity: Entity): string {
  return `${getEntityBinding(entity)}_state`;
}
