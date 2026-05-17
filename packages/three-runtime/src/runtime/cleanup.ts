import type { RuntimeCleanupRegistry, ThreeRuntime } from "./types";

export function attachRuntimeCleanupRegistry(runtime: ThreeRuntime): void {
  runtime.world.cleanup = {
    cleanups: [],
    disposed: false,
  };
}

export function addRuntimeCleanup(runtime: ThreeRuntime, cleanup: () => void): void {
  getRuntimeCleanupRegistry(runtime).cleanups.push(cleanup);
}

export function disposeRuntime(runtime: ThreeRuntime): void {
  const registry = getRuntimeCleanupRegistry(runtime);
  if (registry.disposed) {
    return;
  }

  registry.disposed = true;
  const cleanups = [...registry.cleanups].reverse();
  registry.cleanups.length = 0;
  for (const cleanup of cleanups) {
    cleanup();
  }
}

export function isRuntimeDisposed(runtime: ThreeRuntime): boolean {
  return getRuntimeCleanupRegistry(runtime).disposed;
}

function getRuntimeCleanupRegistry(runtime: ThreeRuntime): RuntimeCleanupRegistry {
  const registry = runtime.world.cleanup;
  if (!registry) {
    throw new Error("Runtime cleanup registry has not been attached.");
  }
  return registry;
}
