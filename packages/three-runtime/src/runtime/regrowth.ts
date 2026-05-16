import { RuntimeFlags } from "./components/core";
import { SourceRegrowthState, SourceStockState } from "./components/progression";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";
import { queryRuntime } from "./bitecs";

const regrowableSourceQuery = queryRuntime([SourceStockState, SourceRegrowthState, RuntimeFlags]);

export function attachRegrowth(runtime: ThreeRuntime): void {
  addFrameSystem(runtime, () => {
    const dt = runtime.world.time.delta;

    for (const entity of regrowableSourceQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) {
        continue;
      }

      if (SourceStockState.stock[entity] > 0) {
        SourceRegrowthState.depleted[entity] = 0;
        SourceRegrowthState.timer[entity] = 0;
        continue;
      }

      if (SourceRegrowthState.depleted[entity] !== 1) {
        SourceRegrowthState.depleted[entity] = 1;
        SourceRegrowthState.timer[entity] = Math.max(0, SourceRegrowthState.delay[entity]);
      }

      if (SourceRegrowthState.timer[entity] > 0) {
        SourceRegrowthState.timer[entity] = Math.max(0, SourceRegrowthState.timer[entity] - dt);
      }

      if (SourceRegrowthState.timer[entity] <= 0) {
        SourceStockState.stock[entity] = SourceRegrowthState.amount[entity];
        SourceRegrowthState.depleted[entity] = 0;
      }
    }
  });
}
