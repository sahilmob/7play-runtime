export type RuntimeObservationScope =
  | { kind: "event"; entity: number; key: string }
  | { kind: "state"; entity: number; state: string }
  | { kind: "entity"; entity: number }
  | { kind: "world"; key: string };

export type RuntimeObservationCleanup = () => void;
export type RuntimeObservationTick = () => void;

export type RuntimeObservationInstance = {
  cleanups: Set<RuntimeObservationCleanup>;
  disposed: boolean;
  id: number;
  scope: RuntimeObservationScope;
  tick?: RuntimeObservationTick;
};

export type RuntimeObservationRegistry = {
  entityObservationIds: Map<number, Set<number>>;
  instances: Map<number, RuntimeObservationInstance>;
  nextId: number;
  scopeObservationIds: Map<string, Set<number>>;
};
