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
  const instance: RuntimeFsmInstance<TContext, TState, TEvent> = {
    machine,
    context: options?.context ?? structuredClone(machine.context),
    state: machine.initial,
  };

  machine.states[machine.initial]?.onEnter?.({
    context: instance.context,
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
>(instance: RuntimeFsmInstance<TContext, TState, TEvent>, event: TEvent): boolean {
  const currentState = instance.state;
  const stateDefinition = instance.machine.states[currentState];
  const transition = stateDefinition?.on?.[event.type as TEvent["type"]];
  if (!transition) {
    return false;
  }

  if (
    transition.guard &&
    !transition.guard({ context: instance.context, event, state: currentState })
  ) {
    return false;
  }

  const nextState = transition.target;
  const nextStateDefinition = instance.machine.states[nextState as TState];
  if (!nextStateDefinition) {
    throw new Error(`Unknown FSM transition target: ${String(nextState)}`);
  }

  stateDefinition?.onExit?.({
    context: instance.context,
    event,
    from: currentState,
    to: nextState,
  });

  transition.effect?.({
    context: instance.context,
    event,
    from: currentState,
    to: nextState,
  });

  instance.state = nextState;

  nextStateDefinition.onEnter?.({
    context: instance.context,
    event,
    from: currentState,
    to: nextState,
  });

  return true;
}

export function matchesRuntimeFsmState<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
>(instance: RuntimeFsmInstance<TContext, TState, TEvent>, expected: TState): boolean {
  return instance.state === expected;
}
