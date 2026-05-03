import T from "typebox";

import type { BindingRefInput } from "../schema/types";
import { System as SystemSchema } from "../schema/systems";

type System = T.Static<typeof SystemSchema>;

const getSoundControllerPausedTarget = (
  soundControllerId: string,
): BindingRefInput => ({
  type: "binding-ref",
  soundControllerId,
  path: ["paused"],
});

const normalizeSoundControllerAlias = (system: System): System | null => {
  switch (system.type) {
    case "resume-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: false,
      } as System;
    case "pause-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: true,
      } as System;
    case "toggle-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: {
          type: "not",
          value: getSoundControllerPausedTarget(
            system.controller.soundControllerId,
          ),
        },
      } as System;
    default:
      return null;
  }
};

export const normalizeSystem = (system: System): System => {
  const normalizedAlias = normalizeSoundControllerAlias(system);

  if (normalizedAlias) {
    return normalizedAlias;
  }

  if (system.type === "if") {
    return {
      ...system,
      then: (system.then as System[]).map(normalizeSystem),
      else: system.else ? (system.else as System[]).map(normalizeSystem) : [],
    } as System;
  }

  return system;
};

export const normalizeSystems = (systems: readonly System[] | undefined) => {
  return (systems ?? []).map(normalizeSystem);
};
