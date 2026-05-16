import type { RuntimeSystems } from "./types";

export function createSystemRegistry(): RuntimeSystems {
  const frame: Array<() => void> = [];
  const update: Array<(() => void) | undefined> = [];

  return {
    frame,
    update,
    addFrame(system: () => void) {
      frame.push(system);
    },
    setEntityUpdate(entity: number, handler: () => void) {
      update[entity] = handler;
    },
    runEntityUpdate(entity: number) {
      update[entity]?.();
    },
  };
}
