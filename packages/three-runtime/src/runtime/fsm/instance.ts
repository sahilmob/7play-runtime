import type {
  RuntimeFsmEvent,
  RuntimeFsmInstance,
  RuntimeFsmMachine,
  RuntimeStateValue,
} from "./types";

export function createRuntimeFsmInstance<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
>(
  machine: RuntimeFsmMachine<TContext, TState, TEvent>,
  options?: {
    context?: TContext;
  },
): RuntimeFsmInstance<TContext, TState, TEvent> {
  const instance: RuntimeFsmInstance<TContext, TState, TEvent> = { machine };
  const context = options?.context ?? structuredClone(machine.context);

  machine.states[machine.initial]?.onEnter?.({
    context,
    event: null,
    from: null,
    to: machine.initial,
  });

  return instance;
}

export function sendRuntimeFsmEvent<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
>(
  instance: RuntimeFsmInstance<TContext, TState, TEvent>,
  currentState: TState,
  context: TContext,
  event: TEvent,
): TState | null {
  const stateDefinition = instance.machine.states[currentState];
  const transition = stateDefinition?.on?.[event.type as TEvent["type"]];
  if (!transition) {
    return null;
  }

  if (transition.guard && !transition.guard({ context, event, state: currentState })) {
    return null;
  }

  const nextState = transition.target;
  const nextStateDefinition = instance.machine.states[nextState as TState];
  if (!nextStateDefinition) {
    throw new Error(`Unknown FSM transition target: ${String(nextState)}`);
  }

  stateDefinition?.onExit?.({
    context,
    event,
    from: currentState,
    to: nextState,
  });

  transition.effect?.({
    context,
    event,
    from: currentState,
    to: nextState,
  });

  nextStateDefinition.onEnter?.({
    context,
    event,
    from: currentState,
    to: nextState,
  });

  return nextState;
}

export function matchesRuntimeFsmState<TState extends RuntimeStateValue>(
  currentState: TState,
  expected: TState,
): boolean {
  return currentState === expected;
}
