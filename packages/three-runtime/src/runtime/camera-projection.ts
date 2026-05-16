import { query as queryV4 } from "bitecs";
import { Vector3 } from "three";
import { Position, RuntimeFlags } from "./components/core";
import { CameraLookTarget, PrimaryCamera } from "./components/camera";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";

const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function attachCameraProjection(runtime: ThreeRuntime): void {
  const cameraQuery = defineQuery([PrimaryCamera, CameraLookTarget, RuntimeFlags]);
  const lookTarget = new Vector3();

  addFrameSystem(runtime, () => {
    for (const entity of cameraQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) continue;

      runtime.camera.position.set(Position.x[entity], Position.y[entity], Position.z[entity]);
      lookTarget.set(
        CameraLookTarget.x[entity],
        CameraLookTarget.y[entity],
        CameraLookTarget.z[entity],
      );
      runtime.camera.lookAt(lookTarget);
    }
  });
}
