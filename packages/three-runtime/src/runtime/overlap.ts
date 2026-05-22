import type { ThreeRuntime } from "./types";
import { createEntityOverlapChecker } from "./spatial";
import { RuntimeFlags } from "./components/core";
import { OverlapLifecycle } from "./components/interaction";
import { addFrameSystem } from "./systems";
import { queryRuntime } from "./bitecs";

export function attachOverlap(runtime: ThreeRuntime): void {
  const entitiesOverlap = createEntityOverlapChecker(runtime);
  const overlapLifecycleQuery = queryRuntime([OverlapLifecycle, RuntimeFlags]);
  const debugName = (entity: number) => runtime.world.metadata.entityNames[entity] || `#${entity}`;

  runtime.world.spatial.entitiesOverlap = entitiesOverlap;

  addFrameSystem(runtime, () => {
    for (const entity of overlapLifecycleQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;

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
          if (runtime.world.debug.overlaps) {
            console.log(`[overlap enter] ${debugName(entity)} -> ${debugName(rule.target)}`);
          }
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
          if (runtime.world.debug.overlaps) {
            console.log(`[overlap exit] ${debugName(entity)} -> ${debugName(rule.target)}`);
          }
          rule.callback();
        }
      }

      for (const rule of runtime.world.interaction.overlapWhileRules[entity] ?? []) {
        if (entitiesOverlap(entity, rule.target)) {
          if (runtime.world.debug.overlapsVerbose) {
            console.log(`[overlap while] ${debugName(entity)} -> ${debugName(rule.target)}`);
          }
          rule.callback();
        }
      }
    }
  });
}
