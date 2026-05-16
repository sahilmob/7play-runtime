import { RuntimeFlags } from "./components/core";
import { CollectSource, collectRules, DepositBuild, depositRules } from "./components/progression";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";
import { queryRuntime } from "./bitecs";

const collectSourceQuery = queryRuntime([CollectSource, RuntimeFlags]);
const depositBuildQuery = queryRuntime([DepositBuild, RuntimeFlags]);

export function attachTransfer(runtime: ThreeRuntime): void {
  addFrameSystem(runtime, () => {
    for (const entity of collectSourceQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || CollectSource.queued[entity] !== 1) continue;
      CollectSource.queued[entity] = 0;
      for (const rule of collectRules[entity] ?? []) {
        const remainingCapacity =
          rule.capacityStore[rule.capacityIndex] - rule.carriedStore[rule.carriedIndex];
        const configuredAmount =
          rule.amountStore !== undefined && rule.amountIndex !== undefined
            ? rule.amountStore[rule.amountIndex]
            : 1;
        const collectAmount = Math.min(
          rule.stockStore[rule.stockIndex],
          Math.max(remainingCapacity, 0),
          Math.max(configuredAmount, 0),
        );
        if (collectAmount > 0) {
          rule.stockStore[rule.stockIndex] -= collectAmount;
          rule.carriedStore[rule.carriedIndex] += collectAmount;
        }
      }
    }
  });

  addFrameSystem(runtime, () => {
    for (const entity of depositBuildQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || DepositBuild.queued[entity] !== 1) continue;
      DepositBuild.queued[entity] = 0;
      for (const rule of depositRules[entity] ?? []) {
        const remaining = rule.goalStore[rule.goalIndex] - rule.progressStore[rule.progressIndex];
        const transferAmount = Math.min(
          rule.carriedStore[rule.carriedIndex],
          Math.max(remaining, 0),
        );
        if (transferAmount > 0) {
          rule.progressStore[rule.progressIndex] += transferAmount;
          rule.carriedStore[rule.carriedIndex] -= transferAmount;
        }
      }
    }
  });
}
