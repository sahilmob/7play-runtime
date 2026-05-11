import type { ValidationAcceptor } from "langium";
import {
  isDetuneSoundOption,
  isLoopSoundOption,
  isOutlineComponent,
  isOutlineColorOption,
  isOutlineOpacityOption,
  isPausedSoundOption,
  isCallSystem,
  isPlaySoundOnceSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
  isVolumeSoundOption,
  type OutlineOption,
  type SoundOption,
  type Entity,
  type Statement,
} from "../generated/ast";
import { getInvalidCallSystemMessage } from "@/semantics/calls";
import { validateAccessesInNode } from "./access-validator";
import {
  validateExpressionKindsInComponent,
  validateExpressionKindsInSystem,
} from "./expression-kind-validator";
import { validateComponentLocals, validateSystemBlockLocals } from "./local-scope-validator";
import {
  forEachDuplicateBy,
  reportDuplicateNode,
  reportDuplicateProperty,
} from "./validation-utils";

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
    for (const child of entity.children) {
      if (child.name === "root") {
        accept("error", "'root' is reserved for the implicit program root entity.", {
          node: child,
          property: "name",
        });
      }
    }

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
      validateAccessesInNode(component, accept);
      validateExpressionKindsInComponent(component, accept);
    }

    for (const system of entity.systems) {
      validateAccessesInNode(system, accept);
      validateExpressionKindsInSystem(system, accept);
      if (isCallSystem(system)) {
        const message = getInvalidCallSystemMessage(system);
        if (message) {
          accept("error", message, { node: system, property: "args" });
        }
      }
    }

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
      validateAccessesInNode(event, accept);
      validateSoundOptionDuplicates(event.callbacks, accept);
      validateSystemBlockLocals(event.callbacks, accept);
      for (const callback of event.callbacks) {
        validateExpressionKindsInSystem(callback, accept);
        if (isCallSystem(callback)) {
          const message = getInvalidCallSystemMessage(callback);
          if (message) {
            accept("error", message, { node: callback, property: "args" });
          }
        }
      }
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

function validateSoundOptionDuplicates(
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
