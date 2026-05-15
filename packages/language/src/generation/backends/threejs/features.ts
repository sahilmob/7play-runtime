import {
  isDragEnd3DEvent,
  isDragMove3DEvent,
  isDragStart3DEvent,
  isOverlapExpr,
  isPauseSoundSystem,
  isPlaySoundOnceSystem,
  isResumeSoundSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isToggleSoundSystem,
  isTouchStart3DEvent,
  type Program3D,
} from "@/generated/ast";
import { walkAst } from "@/validation/validation-utils";

export type ThreeJsRuntimeFeatures = {
  models: boolean;
  sound: boolean;
  touch: boolean;
  drag: boolean;
  overlap: boolean;
};

export function collectThreeJsRuntimeFeatures(program: Program3D): ThreeJsRuntimeFeatures {
  const features: ThreeJsRuntimeFeatures = {
    models: (program.models?.items.length ?? 0) > 0,
    sound: false,
    touch: false,
    drag: false,
    overlap: false,
  };

  walkAst(program.root, (node) => {
    if (
      isSoundControllerSystem(node) ||
      isPlaySoundOnceSystem(node) ||
      isPauseSoundSystem(node) ||
      isResumeSoundSystem(node) ||
      isToggleSoundSystem(node) ||
      isSetVolumeSystem(node)
    ) {
      features.sound = true;
    }

    if (isTouchStart3DEvent(node)) {
      features.touch = true;
    }

    if (isDragStart3DEvent(node) || isDragMove3DEvent(node) || isDragEnd3DEvent(node)) {
      features.drag = true;
    }

    if (isOverlapExpr(node)) {
      features.overlap = true;
    }
  });

  return features;
}
