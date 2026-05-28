import {
  Observable,
  combineLatest as combineLatestStreams,
  debounceTime as debounceStream,
  distinctUntilChanged as distinctUntilChangedStream,
  filter,
  interval,
  map,
  pairwise,
  startWith,
  timer,
} from "rxjs";
import { resolveRuntimeEntityState, subscribeRuntimeStateChanges } from "./fsm/entity";
import { subscribeRuntimeStateSignal } from "./state-signals";
import { resolveRuntimeString } from "./string-table";
import type {
  RuntimeDestroyEvent,
  RuntimeEntityStateChange,
  RuntimeInputEvent,
  ThreeRuntimeWorld,
} from "./types";
import { addRuntimeObservationCleanup, createRuntimeObservation } from "./observation";
import type { RuntimeObservationScope } from "./observation";

export function observeRuntimeObservable<TValue>(
  world: ThreeRuntimeWorld,
  scope: RuntimeObservationScope,
  source$: Observable<TValue>,
  callback: (value: TValue) => void,
): number {
  const observationId = createRuntimeObservation(world, scope);
  const subscription = source$.subscribe((value) => {
    callback(value);
  });
  addRuntimeObservationCleanup(world, observationId, () => subscription.unsubscribe());
  return observationId;
}

export function runtimeFromEventSource(
  world: ThreeRuntimeWorld,
  eventName: RuntimeInputEvent["type"],
): Observable<RuntimeInputEvent> {
  return world.streams.input.pipe(filter((event) => event.type === eventName));
}

export function runtimeFrameSource(
  world: ThreeRuntimeWorld,
): Observable<{ delta: number; elapsed: number }> {
  return world.streams.frame.pipe(
    startWith({ delta: world.time.delta, elapsed: world.time.elapsed }),
  );
}

export function runtimeTimerSource(delayMs: number): Observable<number> {
  return timer(Math.max(0, delayMs)).pipe(map(() => delayMs));
}

export function runtimeIntervalSource(delayMs: number): Observable<number> {
  return interval(Math.max(0, delayMs)).pipe(map((tick) => tick + 1));
}

export function runtimeQuerySource<TValue>(
  world: ThreeRuntimeWorld,
  evaluate: () => TValue[],
): Observable<TValue[]> {
  return runtimeFrameValueSource(world, evaluate, areObservedCollectionsEqual);
}

export function runtimeFrameValueSource<TValue>(
  world: ThreeRuntimeWorld,
  evaluate: () => TValue,
  compare?: (left: TValue, right: TValue) => boolean,
): Observable<TValue> {
  return world.streams.frame.pipe(
    startWith({ delta: world.time.delta, elapsed: world.time.elapsed }),
    map(() => evaluate()),
    distinctUntilChangedStream(compare),
  );
}

export function runtimeQueryChangesSource<TValue>(
  world: ThreeRuntimeWorld,
  evaluate: () => TValue[],
): Observable<{ current: TValue[]; added: TValue[]; removed: TValue[] }> {
  return runtimeQuerySource(world, evaluate).pipe(
    startWith([] as TValue[]),
    pairwise(),
    map(([previous, current]) => createQueryChange(current, previous)),
  );
}

export function runtimeDestroyedSource<TValue>(
  world: ThreeRuntimeWorld,
  target: TValue[] | TValue,
): Observable<RuntimeDestroyEvent> {
  return world.streams.destroy.pipe(
    filter((event) => isObservedDestroyTarget(target, event.target)),
  );
}

export function runtimeStateSource<TValue, TOutput = TValue>(
  world: ThreeRuntimeWorld,
  storeId: string,
  field: string,
  entity: number,
  project?: (value: TValue) => TOutput,
): Observable<TOutput> {
  return new Observable<TOutput>((subscriber) => {
    const unsubscribe = subscribeRuntimeStateSignal(world, storeId, field, entity, (value) => {
      subscriber.next(project ? project(value as TValue) : (value as unknown as TOutput));
    });
    return unsubscribe;
  });
}

export function runtimeStateChangesSource(
  world: ThreeRuntimeWorld,
  entity: number,
): Observable<RuntimeEntityStateChange> {
  return new Observable<RuntimeEntityStateChange>((subscriber) => {
    const unsubscribe = subscribeRuntimeStateChanges(world, entity, (change) => {
      subscriber.next(change);
    });
    return unsubscribe;
  });
}

export function runtimeCurrentStateSource(
  world: ThreeRuntimeWorld,
  entity: number,
): Observable<string> {
  return runtimeStateSource<number, string>(
    world,
    "RuntimeStateMachineState",
    "value",
    entity,
    (value) => resolveRuntimeString(world, value),
  ).pipe(startWith(resolveRuntimeEntityState(world, entity)));
}

export function runtimeMatchesStateSource(
  world: ThreeRuntimeWorld,
  entity: number,
  expectedState: string,
): Observable<boolean> {
  return runtimeCurrentStateSource(world, entity).pipe(
    map((current) => current === expectedState),
    distinctUntilChangedStream(),
  );
}

export function runtimeCombineLatest<TValue>(sources: Observable<TValue>[]): Observable<TValue[]> {
  return combineLatestStreams(sources) as Observable<TValue[]>;
}

export function runtimeDebounceTime<TValue>(
  source$: Observable<TValue>,
  delayMs: number,
): Observable<TValue> {
  return source$.pipe(debounceStream(Math.max(0, delayMs)));
}

export function runtimeDistinctUntilChanged<TValue>(
  source$: Observable<TValue>,
): Observable<TValue> {
  return source$.pipe(distinctUntilChangedStream());
}

export function runtimeFilterSource<TValue>(
  source$: Observable<TValue>,
  predicate: (value: TValue) => boolean,
): Observable<TValue> {
  return source$.pipe(filter(predicate));
}

export function runtimeMapSource<TValue, TOutput>(
  source$: Observable<TValue>,
  project: (value: TValue) => TOutput,
): Observable<TOutput> {
  return source$.pipe(map(project));
}

function areObservedCollectionsEqual(left: unknown[], right: unknown[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    if (resolveObservedValueKey(left[index]) !== resolveObservedValueKey(right[index])) {
      return false;
    }
  }

  return true;
}

function createQueryChange<TValue>(current: TValue[], previous: TValue[]) {
  const previousKeys = new Set(previous.map(resolveObservedValueKey));
  const currentKeys = new Set(current.map(resolveObservedValueKey));
  return {
    current,
    added: current.filter((value) => !previousKeys.has(resolveObservedValueKey(value))),
    removed: previous.filter((value) => !currentKeys.has(resolveObservedValueKey(value))),
  };
}

function resolveObservedValueKey(value: unknown): unknown {
  if (value && typeof value === "object" && "entity" in value) {
    return (value as { entity?: unknown }).entity ?? value;
  }
  return value;
}

function isObservedDestroyTarget(target: unknown[] | unknown, eventTarget: unknown): boolean {
  if (Array.isArray(target)) {
    return target.includes(eventTarget);
  }
  return target === eventTarget;
}
