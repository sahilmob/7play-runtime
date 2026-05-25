import { addRuntimeComponent } from "../bitecs";
import { RuntimeStateMachineState } from "../components/fsm";
import { internRuntimeString, resolveRuntimeString } from "../string-table";
import { createRuntimeFsmMachine } from "./machine";
import { createRuntimeFsmInstance, sendRuntimeFsmEvent } from "./instance";
import type {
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
): void {
  const machine = world.fsm.definitions[machineId];
  if (!machine) {
    throw new Error(`Missing runtime state machine: ${machineId}`);
  }

  addRuntimeComponent(world, RuntimeStateMachineState, entity);
  world.fsm.machineIds[entity] = machineId;
  world.fsm.lifecycleHooks[entity] = hooks;
  const instance = createRuntimeFsmInstance(machine);
  world.fsm.instances[entity] = instance;
  syncRuntimeEntityState(world, entity, instance.state);
  hooks?.onEnter?.(world, {
    entity,
    event: null,
    from: null,
    to: instance.state,
  });
}

export function sendRuntimeEntityStateEvent(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  eventType: string,
): boolean {
  if (entity == null) {
    return false;
  }
  const instance = world.fsm.instances[entity];
  if (!instance) {
    return false;
  }
  const previousState = instance.state;
  const transitioned = sendRuntimeFsmEvent(instance, { type: eventType, payload: undefined });
  if (!transitioned) {
    return false;
  }
  const lifecycleHooks = world.fsm.lifecycleHooks[entity];
  lifecycleHooks?.onExit?.(world, {
    entity,
    event: eventType,
    from: previousState,
    to: instance.state,
  });
  syncRuntimeEntityState(world, entity, instance.state);
  lifecycleHooks?.onEnter?.(world, {
    entity,
    event: eventType,
    from: previousState,
    to: instance.state,
  });
  return true;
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

function syncRuntimeEntityState(world: ThreeRuntimeWorld, entity: number, state: string): void {
  RuntimeStateMachineState.value[entity] = internRuntimeString(world, state);
}
