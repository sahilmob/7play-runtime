import { RuntimeFlags } from "./components/core";
import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "./components/motion";
import { addFrameSystem } from "./systems";
import { moveRuntimeEntityBy, rotateRuntimeEntityBy } from "./transform-authority";
import type { ThreeRuntime } from "./types";
import { queryRuntime } from "./bitecs";

export function attachMotion(runtime: ThreeRuntime): void {
  const linearMotionQuery = queryRuntime([LinearMotion, RuntimeFlags]);
  const angularMotionQuery = queryRuntime([AngularMotion, RuntimeFlags]);
  const linearVelocityQuery = queryRuntime([LinearVelocity, RuntimeFlags]);
  const angularVelocityQuery = queryRuntime([AngularVelocity, RuntimeFlags]);

  addFrameSystem(
    runtime,
    () => {
      for (const entity of linearMotionQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        moveRuntimeEntityBy(
          runtime.world,
          entity,
          LinearMotion.x[entity],
          LinearMotion.y[entity],
          LinearMotion.z[entity],
        );
      }

      for (const entity of angularMotionQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        rotateRuntimeEntityBy(
          runtime.world,
          entity,
          AngularMotion.x[entity],
          AngularMotion.y[entity],
          AngularMotion.z[entity],
        );
      }

      for (const entity of linearVelocityQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        moveRuntimeEntityBy(
          runtime.world,
          entity,
          LinearVelocity.x[entity] * runtime.world.time.delta,
          LinearVelocity.y[entity] * runtime.world.time.delta,
          LinearVelocity.z[entity] * runtime.world.time.delta,
        );
      }

      for (const entity of angularVelocityQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        rotateRuntimeEntityBy(
          runtime.world,
          entity,
          AngularVelocity.x[entity] * runtime.world.time.delta,
          AngularVelocity.y[entity] * runtime.world.time.delta,
          AngularVelocity.z[entity] * runtime.world.time.delta,
        );
      }
    },
    0,
  );
}
