import type { ValidationAcceptor } from "langium";
import {
  isLoopSoundOption,
  isOutlineComponent,
  isOutlineColorOption,
  isOutlineOpacityOption,
  isPausedSoundOption,
  isPlaySoundOnceSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
  isVolumeSoundOption,
  type OutlineOption,
  type SoundOption,
  type Entity,
  type System,
} from "../generated/ast";
import { validateComponentLocals, validateSystemBlockLocals } from "./local-scope-validator";
import {
  forEachDuplicateBy,
  reportDuplicateNode,
  reportDuplicateProperty,
} from "./validation-utils";

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
    forEachDuplicateBy(
      entity.children,
      (child) => child.name,
      (child, value) => {
        reportDuplicateProperty(accept, "error", child, "name", "child name", value);
      },
    );

    forEachDuplicateBy(
      entity.events,
      (event) => event.name,
      (event, value) => {
        reportDuplicateProperty(accept, "error", event, "name", "event name", value);
      },
    );

    forEachDuplicateBy(
      entity.systems.filter(isSoundControllerSystem),
      (system) => system.name,
      (system, value) => {
        reportDuplicateProperty(accept, "error", system, "name", "sound controller name", value);
      },
    );

    validateComponentLocals(entity.components, accept);
    validateSystemBlockLocals(entity.systems, accept);

    for (const component of entity.components) {
      if (isOutlineComponent(component)) {
        forEachDuplicateBy(
          component.options ?? [],
          (option) => getOutlineOptionKind(option),
          (option, value) => {
            reportDuplicateNode(accept, "error", option, "outline option", value);
          },
        );
      }
    }

    validateSoundOptionDuplicates(entity.systems, accept);

    for (const event of entity.events) {
      validateSoundOptionDuplicates(event.callbacks, accept);
      validateSystemBlockLocals(event.callbacks, accept);
    }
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

function validateSoundOptionDuplicates(
  systems: readonly System[],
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
