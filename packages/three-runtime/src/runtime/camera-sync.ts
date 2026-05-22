import { Vector3 } from "three";
import { Position, RuntimeFlags } from "./components/core";
import { CameraBounds, CameraFollow, CameraLookTarget, PrimaryCamera } from "./components/camera";
import { getRuntimeRelationTargets, queryRuntime } from "./bitecs";
import { ChildOf } from "./relations";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime, ThreeRuntimeViewPreset } from "./types";

export function attachCameraSync(runtime: ThreeRuntime): void {
  const cameraQuery = queryRuntime([PrimaryCamera, CameraFollow, CameraBounds, RuntimeFlags]);
  const cameraOffset = createCameraOffset(runtime.view);
  const cameraTarget = new Vector3();

  addFrameSystem(runtime, () => {
    for (const entity of cameraQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      const targetEntity = CameraFollow.target[entity];
      if (targetEntity === 0) continue;
      resolveEntityWorldPosition(runtime, targetEntity, cameraTarget);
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

function resolveEntityWorldPosition(runtime: ThreeRuntime, entity: number, target: Vector3): void {
  target.set(Position.x[entity] ?? 0, Position.y[entity] ?? 0, Position.z[entity] ?? 0);
  let current = entity;

  while (true) {
    const [parent] = [...getRuntimeRelationTargets(runtime.world, current, ChildOf)];
    if (parent === undefined) {
      return;
    }
    target.x += Position.x[parent] ?? 0;
    target.y += Position.y[parent] ?? 0;
    target.z += Position.z[parent] ?? 0;
    current = parent;
  }
}

function createCameraOffset(view: ThreeRuntimeViewPreset): Vector3 {
  switch (view) {
    case "front":
      return new Vector3(0, 0.6, 8.5);
    case "topdown":
      return new Vector3(0, 16, -1.4);
    case "isometric":
      return new Vector3(7, 7, 7);
    default:
      return new Vector3(0, 1.5, 8);
  }
}

function clampAxis(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
