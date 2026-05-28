import { addRuntimeComponent } from "../bitecs";
import { RuntimeStateMachineState } from "../components/fsm";
import { commitRuntimeStateWrite } from "../state-signals";
import { disposeRuntimeObservationScope } from "../observation";
import { internRuntimeString, resolveRuntimeString } from "../string-table";
import { createRuntimeFsmMachine } from "./machine";
import { createRuntimeFsmInstance, sendRuntimeFsmEvent } from "./instance";
import type {
  RuntimeEntityStateChange,
  RuntimeEntityStateMachine,
  RuntimeEntityStateMachineDefinition,
  RuntimeEntityStateLifecycleHooks,
  ThreeRuntimeWorld,
} from "../types";

function normalizeRuntimeStateMachine(
  definition: RuntimeEntityStateMachineDefinition,
): RuntimeEntityStateMachine {
  const states = Object.fromEntries(
    Object.entries(definition.states ?? {}).map(([stateName, transitions]) => [
      stateName,
      {
        on: Object.fromEntries(
          Object.entries(transitions ?? {}).map(([eventName, target]) => [eventName, { target }]),
        ),
      },
    ]),
  );

  return createRuntimeFsmMachine({
    initial: definition.initial,
    context: definition.context ?? {},
    states,
  });
}

export function registerRuntimeStateMachine(
  world: ThreeRuntimeWorld,
  definition: RuntimeEntityStateMachineDefinition,
): number {
  const signature = JSON.stringify({
    initial: definition.initial,
    states: definition.states ?? {},
    context: definition.context ?? {},
  });
  const existingId = world.fsm.ids.get(signature);
  if (existingId !== undefined) {
    return existingId;
  }

  const machine = normalizeRuntimeStateMachine(definition);
  const machineId = world.fsm.definitions.length + 1;
  world.fsm.definitions[machineId] = machine;
  world.fsm.ids.set(signature, machineId);
  return machineId;
}

export function attachRuntimeEntityStateMachine(
  world: ThreeRuntimeWorld,
  entity: number,
  machineId: number,
  hooks?: RuntimeEntityStateLifecycleHooks,
  context?: Record<string, unknown>,
): void {
  const machine = world.fsm.definitions[machineId];
  if (!machine) {
    throw new Error(`Missing runtime state machine: ${machineId}`);
  }

  addRuntimeComponent(world, RuntimeStateMachineState, entity);
  world.fsm.machineIds[entity] = machineId;
  world.fsm.lifecycleHooks[entity] = hooks;
  const instance = createRuntimeFsmInstance(machine, { context });
  world.fsm.instances[entity] = instance;
  syncRuntimeEntityState(world, entity, machine.initial);
  hooks?.onEnter?.(world, {
    entity,
    event: null,
    from: null,
    to: machine.initial,
  });
}

export function sendRuntimeEntityStateEvent(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  eventType: string,
  payload?: Record<string, unknown>,
): boolean {
  if (entity == null) {
    return false;
  }
  const instance = world.fsm.instances[entity];
  if (!instance) {
    return false;
  }
  const previousState = resolveRuntimeEntityState(world, entity);
  if (!previousState) {
    return false;
  }
  const transition = instance.machine.states[previousState]?.on?.[eventType];
  if (!transition) {
    return false;
  }
  return dispatchRuntimeEntityStateEvent(world, entity, eventType, payload);
}

export function enqueueRuntimeEntityStateEvent(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  eventType: string,
  payload?: Record<string, unknown>,
): boolean {
  if (entity == null) {
    return false;
  }
  const instance = world.fsm.instances[entity];
  if (!instance) {
    return false;
  }
  const previousState = resolveRuntimeEntityState(world, entity);
  if (!previousState) {
    return false;
  }
  const transition = instance.machine.states[previousState]?.on?.[eventType];
  if (!transition) {
    return false;
  }
  world.fsm.pendingRemoteEvents.push({ entity, event: eventType, payload });
  return true;
}

export function flushQueuedRuntimeEntityStateEvents(world: ThreeRuntimeWorld): void {
  if (world.fsm.pendingRemoteEvents.length === 0) {
    return;
  }
  const queuedEvents = world.fsm.pendingRemoteEvents.splice(
    0,
    world.fsm.pendingRemoteEvents.length,
  );
  for (const queuedEvent of queuedEvents) {
    dispatchRuntimeEntityStateEvent(
      world,
      queuedEvent.entity,
      queuedEvent.event,
      queuedEvent.payload,
    );
  }
}

function dispatchRuntimeEntityStateEvent(
  world: ThreeRuntimeWorld,
  entity: number,
  eventType: string,
  payload?: Record<string, unknown>,
): boolean {
  const instance = world.fsm.instances[entity];
  if (!instance) {
    return false;
  }
  const context = resolveRuntimeEntityFsmContext(world, entity);
  const previousState = resolveRuntimeEntityState(world, entity);
  if (!previousState) {
    return false;
  }
  const transition = instance.machine.states[previousState]?.on?.[eventType];
  if (!transition) {
    return false;
  }
  const previousPayloadEntries =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? new Map(
          Object.keys(payload).map((key) => [
            key,
            {
              hadKey: Object.prototype.hasOwnProperty.call(context, key),
              value: context[key],
            },
          ]),
        )
      : null;
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    Object.assign(context, payload);
  }
  const resolvedNextState = sendRuntimeFsmEvent(instance, previousState, context, {
    type: eventType,
    payload,
  });
  if (!resolvedNextState) {
    if (previousPayloadEntries) {
      for (const [key, entry] of previousPayloadEntries) {
        if (entry.hadKey) {
          context[key] = entry.value;
        } else {
          delete context[key];
        }
      }
    }
    return false;
  }
  const lifecycleHooks = world.fsm.lifecycleHooks[entity];
  lifecycleHooks?.onExit?.(world, {
    entity,
    event: eventType,
    from: previousState,
    to: resolvedNextState,
  });
  syncRuntimeEntityState(world, entity, resolvedNextState);
  emitRuntimeStateChange(world, {
    entity,
    event: eventType,
    from: previousState,
    to: resolvedNextState,
  });
  lifecycleHooks?.onEnter?.(world, {
    entity,
    event: eventType,
    from: previousState,
    to: resolvedNextState,
  });
  const previousScope = {
    kind: "state" as const,
    entity,
    state: previousState,
  };
  disposeRuntimeObservationScope(world, previousScope);
  return true;
}

function resolveRuntimeEntityFsmContext(
  world: ThreeRuntimeWorld,
  entity: number,
): Record<string, unknown> {
  const namedSlot = world.metadata.namedEntitySlots[entity];
  if (namedSlot) {
    return (
      (namedSlot.owner[namedSlot.key] as { fsm?: { context?: Record<string, unknown> } })?.fsm
        ?.context ?? {}
    );
  }
  const runtimeSlot = world.metadata.runtimeObjectSlots[entity];
  if (runtimeSlot) {
    return (
      (runtimeSlot.items[runtimeSlot.index] as { fsm?: { context?: Record<string, unknown> } })?.fsm
        ?.context ?? {}
    );
  }
  return {};
}

export function matchesRuntimeEntityState(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  expectedState: string,
): boolean {
  if (entity == null) {
    return false;
  }
  return resolveRuntimeEntityState(world, entity) === expectedState;
}

export function registerRuntimeEntityStateLifecycle(
  world: ThreeRuntimeWorld,
  entity: number,
  hooks: RuntimeEntityStateLifecycleHooks,
): void {
  world.fsm.lifecycleHooks[entity] = hooks;
  const currentState = resolveRuntimeEntityState(world, entity);
  if (!currentState) {
    return;
  }
  hooks.onEnter?.(world, {
    entity,
    event: null,
    from: null,
    to: currentState,
  });
}

export function resolveRuntimeEntityState(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): string {
  if (entity == null) {
    return "";
  }
  return resolveRuntimeString(world, RuntimeStateMachineState.value[entity]);
}

export function subscribeRuntimeStateChanges(
  world: ThreeRuntimeWorld,
  entity: number,
  listener: (change: RuntimeEntityStateChange) => void,
): () => void {
  const transitionListeners = (world.fsm.transitionListeners ??= []);
  let listeners = transitionListeners[entity];
  if (!listeners) {
    listeners = new Set();
    transitionListeners[entity] = listeners;
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      transitionListeners[entity] = undefined;
    }
  };
}

export function disposeRuntimeEntityStateChanges(world: ThreeRuntimeWorld, entity: number): void {
  world.fsm.transitionListeners?.[entity]?.clear();
  if (world.fsm.transitionListeners) {
    world.fsm.transitionListeners[entity] = undefined;
  }
}

function syncRuntimeEntityState(world: ThreeRuntimeWorld, entity: number, state: string): void {
  const prev = RuntimeStateMachineState.value[entity];
  RuntimeStateMachineState.value[entity] = internRuntimeString(world, state);
  commitRuntimeStateWrite(
    world,
    "RuntimeStateMachineState",
    "value",
    entity,
    prev,
    RuntimeStateMachineState.value[entity],
  );
}

function emitRuntimeStateChange(world: ThreeRuntimeWorld, change: RuntimeEntityStateChange): void {
  const listeners = world.fsm.transitionListeners?.[change.entity];
  if (!listeners || listeners.size === 0) {
    return;
  }
  for (const listener of listeners) {
    listener(change);
  }
}
