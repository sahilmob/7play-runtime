import { Position, Rotation, RuntimeFlags } from "./components/core";
import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "./components/motion";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";
import { queryRuntime } from "./bitecs";

export function attachMotion(runtime: ThreeRuntime): void {
  const linearMotionQuery = queryRuntime([LinearMotion, RuntimeFlags]);
  const angularMotionQuery = queryRuntime([AngularMotion, RuntimeFlags]);
  const linearVelocityQuery = queryRuntime([LinearVelocity, RuntimeFlags]);
  const angularVelocityQuery = queryRuntime([AngularVelocity, RuntimeFlags]);

  addFrameSystem(runtime, () => {
    for (const entity of linearMotionQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      Position.x[entity] += LinearMotion.x[entity];
      Position.y[entity] += LinearMotion.y[entity];
      Position.z[entity] += LinearMotion.z[entity];
    }

    for (const entity of angularMotionQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      Rotation.x[entity] += AngularMotion.x[entity];
      Rotation.y[entity] += AngularMotion.y[entity];
      Rotation.z[entity] += AngularMotion.z[entity];
    }

    for (const entity of linearVelocityQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      Position.x[entity] += LinearVelocity.x[entity] * runtime.world.time.delta;
      Position.y[entity] += LinearVelocity.y[entity] * runtime.world.time.delta;
      Position.z[entity] += LinearVelocity.z[entity] * runtime.world.time.delta;
    }

    for (const entity of angularVelocityQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      Rotation.x[entity] += AngularVelocity.x[entity] * runtime.world.time.delta;
      Rotation.y[entity] += AngularVelocity.y[entity] * runtime.world.time.delta;
      Rotation.z[entity] += AngularVelocity.z[entity] * runtime.world.time.delta;
    }
  });
}
