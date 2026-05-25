import { Position, Rotation, RuntimeFlags, Scale, Transform } from "./components/core";
import { getRuntimeObject3D } from "./core";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";
import { queryRuntime } from "./bitecs";
import { toRadians } from "../lib/helpers";

export function attachRenderSync(runtime: ThreeRuntime): void {
  const renderQuery = queryRuntime([Transform, RuntimeFlags]);

  addFrameSystem(
    runtime,
    () => {
      for (const entity of renderQuery(runtime.world)) {
        const object = getRuntimeObject3D(runtime, entity);
        if (!object) continue;
        object.position.set(Position.x[entity], Position.y[entity], Position.z[entity]);
        object.rotation.set(
          toRadians(Rotation.x[entity]),
          toRadians(Rotation.y[entity]),
          toRadians(Rotation.z[entity]),
        );
        object.scale.set(Scale.x[entity], Scale.y[entity], Scale.z[entity]);
        object.visible = RuntimeFlags.visible[entity] === 1;
      }
    },
    1000,
  );
}
