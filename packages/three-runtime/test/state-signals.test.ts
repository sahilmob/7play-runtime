import { describe, expect, it, vi } from "vitest";

import { addRuntimeComponent, addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeFlags } from "@/runtime/components/core";
import {
  commitRuntimeStateWrite,
  disposeRuntimeEntityStateSignals,
  getRuntimeStateSignalVersion,
  subscribeRuntimeStateSignal,
} from "@/runtime/state-signals";
import { createRuntimeWorld } from "@/runtime/world";

describe("three-runtime/state-signals", () => {
  it("tracks versions and notifies listeners when a state field changes", () => {
    const world = createRuntimeWorld();
    const entity = addRuntimeEntity(world);
    addRuntimeComponent(world, RuntimeFlags, entity);
    RuntimeFlags.alive[entity] = 1;
    RuntimeFlags.active[entity] = 1;
    RuntimeFlags.visible[entity] = 1;

    const listener = vi.fn();
    const unsubscribe = subscribeRuntimeStateSignal(
      world,
      "runner_state",
      "score",
      entity,
      listener,
    );

    commitRuntimeStateWrite(world, "runner_state", "score", entity, 0, 1);

    expect(getRuntimeStateSignalVersion(world, "runner_state", "score", entity)).toBe(1);
    expect(listener).toHaveBeenCalledWith(1, 0);

    commitRuntimeStateWrite(world, "runner_state", "score", entity, 1, 1);

    expect(getRuntimeStateSignalVersion(world, "runner_state", "score", entity)).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    commitRuntimeStateWrite(world, "runner_state", "score", entity, 1, 2);

    expect(getRuntimeStateSignalVersion(world, "runner_state", "score", entity)).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("cleans entity subscriptions when the entity is disposed", () => {
    const world = createRuntimeWorld();
    const entity = addRuntimeEntity(world);
    const listener = vi.fn();

    subscribeRuntimeStateSignal(world, "runner_state", "score", entity, listener);
    commitRuntimeStateWrite(world, "runner_state", "score", entity, 0, 1);

    disposeRuntimeEntityStateSignals(world, entity);
    commitRuntimeStateWrite(world, "runner_state", "score", entity, 1, 2);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(getRuntimeStateSignalVersion(world, "runner_state", "score", entity)).toBe(1);
  });
});
