import type { ThreeRuntime } from "./types";
import { createEntityOverlapChecker } from "./spatial";

export function attachOverlap(runtime: ThreeRuntime): void {
  const entitiesOverlap = createEntityOverlapChecker(runtime);
  runtime.world.spatial.entitiesOverlap = entitiesOverlap;
}
