import type {
  RuntimeFsmDefinition,
  RuntimeFsmEvent,
  RuntimeFsmMachine,
  RuntimeStateValue,
} from "./types";

export function createRuntimeFsmMachine<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
>(
  definition: RuntimeFsmDefinition<TContext, TState, TEvent>,
): RuntimeFsmMachine<TContext, TState, TEvent> {
  if (!(definition.initial in definition.states)) {
    throw new Error(`Unknown initial FSM state: ${String(definition.initial)}`);
  }

  return {
    kind: "runtime-fsm-machine",
    ...definition,
  };
}
