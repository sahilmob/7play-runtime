import type { ThreeRuntime } from "./types";
import { createEntityOverlapChecker } from "./spatial";
import { query as queryV4 } from "bitecs";
import { RuntimeFlags } from "./components/core";
import { OverlapLifecycle } from "./components/interaction";
import { addFrameSystem } from "./systems";

const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function attachOverlap(runtime: ThreeRuntime): void {
  const entitiesOverlap = createEntityOverlapChecker(runtime);
  const overlapLifecycleQuery = defineQuery([OverlapLifecycle, RuntimeFlags]);

  runtime.spatial.entitiesOverlap = entitiesOverlap;

  addFrameSystem(runtime, () => {
    for (const entity of overlapLifecycleQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) continue;

      for (const rule of runtime.world.interaction.overlapQueueRules[entity] ?? []) {
        const isOverlapping = entitiesOverlap(entity, rule.target);
        if (isOverlapping && !rule.active) {
          rule.active = true;
          const gateActive =
            rule.gateStore === undefined ||
            rule.gateIndex === undefined ||
            rule.gateStore[rule.gateIndex] === 1;
          const blockInactive =
            rule.blockStore === undefined ||
            rule.blockIndex === undefined ||
            rule.blockStore[rule.blockIndex] !== 1;
          if (gateActive && blockInactive) {
            rule.queueStore[rule.queueIndex] = 1;
          }
        } else if (!isOverlapping) {
          rule.active = false;
        }
      }

      for (const rule of runtime.world.interaction.overlapBooleanFlagRules[entity] ?? []) {
        const isOverlapping = entitiesOverlap(entity, rule.target);
        const gateActive =
          rule.gateStore === undefined ||
          rule.gateIndex === undefined ||
          rule.gateStore[rule.gateIndex] === 1;
        rule.flagStore[rule.flagIndex] = isOverlapping && gateActive ? 1 : 0;
      }

      for (const rule of runtime.world.interaction.overlapEnterRules[entity] ?? []) {
        const isOverlapping = entitiesOverlap(entity, rule.target);
        if (isOverlapping && !rule.active) {
          rule.active = true;
          rule.callback();
        } else if (!isOverlapping) {
          rule.active = false;
        }
      }

      for (const rule of runtime.world.interaction.overlapExitRules[entity] ?? []) {
        const isOverlapping = entitiesOverlap(entity, rule.target);
        if (isOverlapping) {
          rule.active = true;
        } else if (rule.active) {
          rule.active = false;
          rule.callback();
        }
      }
    }
  });
}
