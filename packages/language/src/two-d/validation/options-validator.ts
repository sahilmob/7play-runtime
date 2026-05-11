import type { ValidationAcceptor } from "langium";
import {
  isDetuneSoundOption,
  isLoopSoundOption,
  isOutlineColorOption,
  isOutlineComponent,
  isOutlineOpacityOption,
  isPausedSoundOption,
  isPlaySoundOnceSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
  isVolumeSoundOption,
  type Component,
  type OutlineOption,
  type SoundOption,
  type Statement,
} from "@/generated/ast";
import { forEachDuplicateBy, reportDuplicateNode } from "@/validation/validation-utils";

export function validateComponentOptionDuplicates(
  components: readonly Component[],
  accept: ValidationAcceptor,
): void {
  for (const component of components) {
    if (!isOutlineComponent(component)) {
      continue;
    }

    forEachDuplicateBy(
      component.options ?? [],
      (option) => getOutlineOptionKind(option),
      (option, value) => {
        reportDuplicateNode(accept, "error", option, "outline option", value);
      },
    );
  }
}

export function validateSoundOptionDuplicates(
  systems: readonly Statement[],
  accept: ValidationAcceptor,
): void {
  for (const system of systems) {
    if (!isSoundControllerSystem(system) && !isPlaySoundOnceSystem(system)) {
      continue;
    }

    forEachDuplicateBy(
      system.options ?? [],
      (option) => getSoundOptionKind(option),
      (option, value) => {
        reportDuplicateNode(accept, "error", option, "sound option", value);
      },
    );
  }
}

function getOutlineOptionKind(option: OutlineOption): string | undefined {
  if (isOutlineColorOption(option)) {
    return "color";
  }
  if (isOutlineOpacityOption(option)) {
    return "opacity";
  }
}

function getSoundOptionKind(option: SoundOption): string | undefined {
  if (isLoopSoundOption(option)) {
    return "loop";
  }
  if (isDetuneSoundOption(option)) {
    return "detune";
  }
  if (isPausedSoundOption(option)) {
    return "paused";
  }
  if (isVolumeSoundOption(option)) {
    return "volume";
  }
  if (isSpeedSoundOption(option)) {
    return "speed";
  }
}
