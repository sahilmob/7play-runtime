import { query as queryV4 } from "bitecs";
import { Vector3 } from "three";
import { Position, RuntimeFlags } from "./components/core";
import { CameraBounds, CameraFollow, CameraLookTarget, PrimaryCamera } from "./components/camera";
import { getRuntimeObject3D } from "./core";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime, ThreeRuntimeViewPreset } from "./types";

const defineQuery = (components: object[]) => (world: object) =>
  queryV4(world as never, components as never);

export function attachCameraSync(runtime: ThreeRuntime): void {
  const cameraQuery = defineQuery([PrimaryCamera, CameraFollow, CameraBounds, RuntimeFlags]);
  const cameraOffset = createCameraOffset(runtime.view);
  const cameraTarget = new Vector3();

  addFrameSystem(runtime, () => {
    for (const entity of cameraQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) continue;
      const targetEntity = CameraFollow.target[entity];
      if (targetEntity === 0) continue;
      const object = getRuntimeObject3D(runtime, targetEntity);
      if (!object) continue;

      object.getWorldPosition(cameraTarget);
      if (CameraBounds.enabled[entity] === 1) {
        cameraTarget.x = clampAxis(
          cameraTarget.x,
          CameraBounds.minX[entity],
          CameraBounds.maxX[entity],
        );
        cameraTarget.z = clampAxis(
          cameraTarget.z,
          CameraBounds.minZ[entity],
          CameraBounds.maxZ[entity],
        );
      }

      Position.x[entity] = cameraTarget.x + cameraOffset.x;
      Position.y[entity] = cameraTarget.y + cameraOffset.y;
      Position.z[entity] = cameraTarget.z + cameraOffset.z;
      CameraLookTarget.x[entity] = cameraTarget.x;
      CameraLookTarget.y[entity] = cameraTarget.y;
      CameraLookTarget.z[entity] = cameraTarget.z;
    }
  });
}

function createCameraOffset(view: ThreeRuntimeViewPreset): Vector3 {
  switch (view) {
    case "isometric":
      return new Vector3(7, 7, 7);
    default:
      return new Vector3(0, 1.5, 8);
  }
}

function clampAxis(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
