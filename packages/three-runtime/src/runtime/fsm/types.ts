export type RuntimeStateValue = string;

export type RuntimeFsmEvent<TType extends string = string, TPayload = void> = {
  type: TType;
  payload: TPayload;
};

export type RuntimeFsmGuardContext<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  context: TContext;
  event: TEvent;
  state: TState;
};

export type RuntimeFsmEffectContext<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  context: TContext;
  event: TEvent;
  from: TState;
  to: TState;
};

export type RuntimeFsmLifecycleContext<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  context: TContext;
  event: TEvent | null;
  from: TState | null;
  to: TState;
};

export type RuntimeFsmTransitionDefinition<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  target: TState;
  guard?: (args: RuntimeFsmGuardContext<TContext, TState, TEvent>) => boolean;
  effect?: (args: RuntimeFsmEffectContext<TContext, TState, TEvent>) => void;
};

export type RuntimeFsmStateDefinition<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  on?: Partial<Record<TEvent["type"], RuntimeFsmTransitionDefinition<TContext, TState, TEvent>>>;
  onEnter?: (args: RuntimeFsmLifecycleContext<TContext, TState, TEvent>) => void;
  onExit?: (args: RuntimeFsmLifecycleContext<TContext, TState, TEvent>) => void;
};

export type RuntimeFsmDefinition<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  initial: TState;
  context: TContext;
  states: Record<TState, RuntimeFsmStateDefinition<TContext, TState, TEvent>>;
};

export type RuntimeFsmMachine<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = RuntimeFsmDefinition<TContext, TState, TEvent> & {
  kind: "runtime-fsm-machine";
};

export type RuntimeFsmInstance<
  TContext,
  TState extends RuntimeStateValue,
  TEvent extends RuntimeFsmEvent,
> = {
  machine: RuntimeFsmMachine<TContext, TState, TEvent>;
  context: TContext;
  state: TState;
};
