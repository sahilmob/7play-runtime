import { describe, expect, it } from "vitest";

import { addRuntimeEntity } from "@/runtime/bitecs";
import { RuntimeStateMachineState } from "@/runtime/components/fsm";
import {
  attachRuntimeEntityStateMachine,
  createRuntimeFsmInstance,
  createRuntimeFsmMachine,
  enqueueRuntimeEntityStateEvent,
  flushQueuedRuntimeEntityStateEvents,
  matchesRuntimeFsmState,
  matchesRuntimeEntityState,
  registerRuntimeStateMachine,
  registerRuntimeEntityStateLifecycle,
  resolveRuntimeEntityState,
  sendRuntimeFsmEvent,
  sendRuntimeEntityStateEvent,
  subscribeRuntimeStateChanges,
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

    const context = structuredClone(machine.context);
    createRuntimeFsmInstance(machine, { context });

    expect(context).toEqual({ count: 0 });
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

    const context = structuredClone(machine.context);
    const instance = createRuntimeFsmInstance(machine, { context });
    calls.length = 0;

    const nextState = sendRuntimeFsmEvent(instance, "idle", context, {
      type: "START",
      payload: undefined,
    });

    expect(nextState).toBe("moving");
    expect(context.count).toBe(1);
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

    const context = structuredClone(machine.context);
    const instance = createRuntimeFsmInstance(machine, { context });

    expect(
      sendRuntimeFsmEvent(instance, "idle", context, {
        type: "START",
        payload: undefined,
      }),
    ).toBe(null);
    expect(matchesRuntimeFsmState("idle", "idle")).toBe(true);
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

    const firstContext = structuredClone(machine.context);
    const secondContext = structuredClone(machine.context);
    const first = createRuntimeFsmInstance(machine, { context: firstContext });
    createRuntimeFsmInstance(machine, { context: secondContext });

    sendRuntimeFsmEvent(first, "idle", firstContext, { type: "BUMP", payload: undefined });

    expect(firstContext.nested.count).toBe(1);
    expect(secondContext.nested.count).toBe(0);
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

  it("emits stateChanges only for real transitions with full payload", () => {
    const world = createRuntimeWorld();
    const entity = addRuntimeEntity(world);
    const changes: string[] = [];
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
    const unsubscribe = subscribeRuntimeStateChanges(world, entity, (change) => {
      changes.push(
        `${change.from ?? "null"}->${change.to}:${change.event ?? "null"}:${change.entity}`,
      );
    });

    expect(changes).toEqual([]);
    expect(sendRuntimeEntityStateEvent(world, entity, "START")).toBe(true);
    expect(sendRuntimeEntityStateEvent(world, entity, "STOP")).toBe(true);
    expect(changes).toEqual([`idle->moving:START:${entity}`, `moving->idle:STOP:${entity}`]);

    unsubscribe();
    expect(sendRuntimeEntityStateEvent(world, entity, "START")).toBe(true);
    expect(changes).toEqual([`idle->moving:START:${entity}`, `moving->idle:STOP:${entity}`]);
  });

  it("queues remote entity state events and flushes them in batches", () => {
    const world = createRuntimeWorld();
    const sourceEntity = addRuntimeEntity(world);
    const targetEntity = addRuntimeEntity(world);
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

    attachRuntimeEntityStateMachine(world, sourceEntity, machineId);
    attachRuntimeEntityStateMachine(world, targetEntity, machineId);

    const changes: string[] = [];
    const unsubscribe = subscribeRuntimeStateChanges(world, targetEntity, (change) => {
      changes.push(`${change.from ?? "null"}->${change.to}:${change.event ?? "null"}`);
      if (change.to === "moving") {
        expect(enqueueRuntimeEntityStateEvent(world, targetEntity, "STOP")).toBe(true);
      }
    });

    expect(enqueueRuntimeEntityStateEvent(world, targetEntity, "START")).toBe(true);
    expect(resolveRuntimeEntityState(world, targetEntity)).toBe("idle");
    expect(changes).toEqual([]);

    flushQueuedRuntimeEntityStateEvents(world);
    expect(resolveRuntimeEntityState(world, targetEntity)).toBe("moving");
    expect(changes).toEqual(["idle->moving:START"]);

    flushQueuedRuntimeEntityStateEvents(world);
    expect(resolveRuntimeEntityState(world, targetEntity)).toBe("idle");
    expect(changes).toEqual(["idle->moving:START", "moving->idle:STOP"]);

    unsubscribe();
  });
});
