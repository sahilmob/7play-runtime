import {
  Observable,
  combineLatest as combineLatestStreams,
  concatMap as concatMapStream,
  debounceTime as debounceStream,
  distinctUntilChanged as distinctUntilChangedStream,
  filter,
  from as fromStream,
  interval,
  map,
  pairwise,
  shareReplay,
  startWith,
  timer,
} from "rxjs";
import {
  anticipate as popmotionAnticipate,
  backIn as popmotionBackIn,
  backInOut as popmotionBackInOut,
  backOut as popmotionBackOut,
  circIn as popmotionCircIn,
  circInOut as popmotionCircInOut,
  circOut as popmotionCircOut,
  easeIn as popmotionEaseIn,
  easeInOut as popmotionEaseInOut,
  easeOut as popmotionEaseOut,
  linear as popmotionLinear,
} from "popmotion";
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

export function runtimeTweenSource(
  world: ThreeRuntimeWorld,
  options: {
    duration: number;
    ease?: string;
  },
): Observable<number> {
  return new Observable<number>((subscriber) => {
    const durationMs = Math.max(0, options.duration);
    const ease = resolveRuntimeTweenEasing(options.ease);
    const startElapsedMs = world.time.elapsed * 1000;
    let subscription: { unsubscribe(): void } | null = null;

    const emitProgress = (elapsedSeconds: number) => {
      const progress =
        durationMs === 0
          ? 1
          : Math.min(Math.max((elapsedSeconds * 1000 - startElapsedMs) / durationMs, 0), 1);
      subscriber.next(ease(progress));
      if (progress >= 1) {
        subscriber.complete();
        subscription?.unsubscribe();
      }
    };

    emitProgress(world.time.elapsed);
    subscription = world.streams.frame.subscribe((frame) => {
      emitProgress(frame.elapsed);
    });

    return () => subscription?.unsubscribe();
  });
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

export function runtimeFromSource<TValue>(source: readonly TValue[]): Observable<TValue> {
  return fromStream(source);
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

export function runtimeConcatMapSource<TValue, TOutput>(
  source$: Observable<TValue>,
  project: (value: TValue) => Observable<TOutput>,
): Observable<TOutput> {
  return source$.pipe(concatMapStream(project));
}

export function runtimeShareLatestSource<TValue>(source$: Observable<TValue>): Observable<TValue> {
  return source$.pipe(shareReplay({ bufferSize: 1, refCount: true }));
}

function resolveRuntimeTweenEasing(name: string | undefined): (progress: number) => number {
  switch (name) {
    case "linear":
      return popmotionLinear;
    case "easeIn":
      return popmotionEaseIn;
    case "easeInOut":
      return popmotionEaseInOut;
    case "circIn":
      return popmotionCircIn;
    case "circOut":
      return popmotionCircOut;
    case "circInOut":
      return popmotionCircInOut;
    case "backIn":
      return popmotionBackIn;
    case "backOut":
      return popmotionBackOut;
    case "backInOut":
      return popmotionBackInOut;
    case "anticipate":
      return popmotionAnticipate;
    case "easeOut":
    default:
      return popmotionEaseOut;
  }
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
