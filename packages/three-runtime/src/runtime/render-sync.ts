import { query as queryV4 } from "bitecs";
import { Position, Rotation, RuntimeFlags, Scale, Transform } from "./components/core";
import { getRuntimeObject3D } from "./core";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";

const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function attachRenderSync(runtime: ThreeRuntime): void {
  const renderQuery = defineQuery([Transform, RuntimeFlags]);

  addFrameSystem(runtime, () => {
    for (const entity of renderQuery(runtime.world)) {
      const object = getRuntimeObject3D(runtime, entity);
      if (!object) continue;
      object.position.set(Position.x[entity], Position.y[entity], Position.z[entity]);
      object.rotation.set(Rotation.x[entity], Rotation.y[entity], Rotation.z[entity]);
      object.scale.set(Scale.x[entity], Scale.y[entity], Scale.z[entity]);
      object.visible = RuntimeFlags.visible[entity] === 1;
    }
  });
}
