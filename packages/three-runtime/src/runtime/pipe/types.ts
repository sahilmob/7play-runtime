export type RuntimePipeScope =
  | { kind: "event"; entity: number; key: string }
  | { kind: "state"; entity: number; state: string }
  | { kind: "entity"; entity: number }
  | { kind: "world"; key: string };

export type RuntimePipeCleanup = () => void;

export type RuntimePipeInstance = {
  cleanups: Set<RuntimePipeCleanup>;
  disposed: boolean;
  id: number;
  scope: RuntimePipeScope;
};

export type RuntimePipeRegistry = {
  entityPipeIds: Map<number, Set<number>>;
  instances: Map<number, RuntimePipeInstance>;
  nextId: number;
  scopePipeIds: Map<string, Set<number>>;
};
