import { describe, expect, it } from "vitest";

import { addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeStateMachineState } from "@/runtime/components/fsm";
import {
  attachRuntimeEntityStateMachine,
  createRuntimeFsmInstance,
  createRuntimeFsmMachine,
  matchesRuntimeFsmState,
  matchesRuntimeEntityState,
  registerRuntimeStateMachine,
  registerRuntimeEntityStateLifecycle,
  resolveRuntimeEntityState,
  sendRuntimeFsmEvent,
  sendRuntimeEntityStateEvent,
} from "@/runtime/fsm";
import { resolveRuntimeString } from "@/runtime/string-table";
import { createRuntimeWorld } from "@/runtime/world";

describe("three-runtime/fsm", () => {
  it("creates an instance in the initial state and runs initial enter", () => {
    const visited: string[] = [];
    const machine = createRuntimeFsmMachine<
      { count: number },
      "idle",
      { type: "BOOT"; payload: undefined }
    >({
      initial: "idle",
      context: { count: 0 },
      states: {
        idle: {
          onEnter({ from, to }) {
            visited.push(`${String(from)}->${to}`);
          },
        },
      },
    });

    const instance = createRuntimeFsmInstance(machine);

    expect(instance.state).toBe("idle");
    expect(instance.context).toEqual({ count: 0 });
    expect(visited).toEqual(["null->idle"]);
  });

  it("runs exit, effect, and enter in order across a valid transition", () => {
    const calls: string[] = [];
    const machine = createRuntimeFsmMachine<
      { count: number },
      "idle" | "moving",
      { type: "START"; payload: undefined }
    >({
      initial: "idle",
      context: { count: 0 },
      states: {
        idle: {
          on: {
            START: {
              target: "moving",
              effect({ context }) {
                context.count += 1;
                calls.push("effect");
              },
            },
          },
          onExit() {
            calls.push("exit");
          },
        },
        moving: {
          onEnter() {
            calls.push("enter");
          },
        },
      },
    });

    const instance = createRuntimeFsmInstance(machine);
    calls.length = 0;

    const transitioned = sendRuntimeFsmEvent(instance, {
      type: "START",
      payload: undefined,
    });

    expect(transitioned).toBe(true);
    expect(instance.state).toBe("moving");
    expect(instance.context.count).toBe(1);
    expect(calls).toEqual(["exit", "effect", "enter"]);
  });

  it("blocks guarded transitions and leaves state unchanged", () => {
    const machine = createRuntimeFsmMachine<
      { ready: boolean },
      "idle" | "moving",
      { type: "START"; payload: undefined }
    >({
      initial: "idle",
      context: { ready: false },
      states: {
        idle: {
          on: {
            START: {
              target: "moving",
              guard({ context }) {
                return context.ready;
              },
            },
          },
        },
        moving: {},
      },
    });

    const instance = createRuntimeFsmInstance(machine);

    expect(
      sendRuntimeFsmEvent(instance, {
        type: "START",
        payload: undefined,
      }),
    ).toBe(false);
    expect(matchesRuntimeFsmState(instance, "idle")).toBe(true);
  });

  it("clones default context per instance", () => {
    const machine = createRuntimeFsmMachine<
      { nested: { count: number } },
      "idle",
      { type: "BUMP"; payload: undefined }
    >({
      initial: "idle",
      context: { nested: { count: 0 } },
      states: {
        idle: {
          on: {
            BUMP: {
              target: "idle",
              effect({ context }) {
                context.nested.count += 1;
              },
            },
          },
        },
      },
    });

    const first = createRuntimeFsmInstance(machine);
    const second = createRuntimeFsmInstance(machine);

    sendRuntimeFsmEvent(first, { type: "BUMP", payload: undefined });

    expect(first.context.nested.count).toBe(1);
    expect(second.context.nested.count).toBe(0);
    expect(machine.context.nested.count).toBe(0);
  });

  it("attaches runtime entity state machines and dispatches string events", () => {
    const world = createRuntimeWorld();
    const entity = addRuntimeEntity(world);
    const machineId = registerRuntimeStateMachine(world, {
      initial: "idle",
      states: {
        idle: {
          START: "moving",
        },
        moving: {
          STOP: "idle",
        },
      },
    });

    attachRuntimeEntityStateMachine(world, entity, machineId);

    expect(matchesRuntimeEntityState(world, entity, "idle")).toBe(true);
    expect(resolveRuntimeEntityState(world, entity)).toBe("idle");
    expect(resolveRuntimeString(world, RuntimeStateMachineState.value[entity])).toBe("idle");
    expect(sendRuntimeEntityStateEvent(world, entity, "START")).toBe(true);
    expect(matchesRuntimeEntityState(world, entity, "moving")).toBe(true);
    expect(resolveRuntimeEntityState(world, entity)).toBe("moving");
    expect(sendRuntimeEntityStateEvent(world, entity, "STOP")).toBe(true);
    expect(matchesRuntimeEntityState(world, entity, "idle")).toBe(true);
  });

  it("supports entity-scoped lifecycle hooks around transitioned states", () => {
    const world = createRuntimeWorld();
    const entity = addRuntimeEntity(world);
    const calls: string[] = [];
    const machineId = registerRuntimeStateMachine(world, {
      initial: "idle",
      states: {
        idle: {
          START: "moving",
        },
        moving: {},
      },
    });

    attachRuntimeEntityStateMachine(world, entity, machineId);
    registerRuntimeEntityStateLifecycle(world, entity, {
      onEnter(_world, context) {
        calls.push(`enter:${context.from ?? "null"}->${context.to}:${context.event ?? "null"}`);
      },
      onExit(_world, context) {
        calls.push(`exit:${context.from ?? "null"}->${context.to}:${context.event ?? "null"}`);
      },
    });

    expect(calls).toEqual(["enter:null->idle:null"]);
    expect(sendRuntimeEntityStateEvent(world, entity, "START")).toBe(true);
    expect(calls).toEqual([
      "enter:null->idle:null",
      "exit:idle->moving:START",
      "enter:idle->moving:START",
    ]);
  });
});
