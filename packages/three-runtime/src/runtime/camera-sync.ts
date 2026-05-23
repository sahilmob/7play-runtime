import { Vector3 } from "three";
import { Position, RuntimeFlags } from "./components/core";
import { CameraBounds, CameraFollow, CameraLookTarget, PrimaryCamera } from "./components/camera";
import { getRuntimeRelationTargets, queryRuntime } from "./bitecs";
import { ChildOf } from "./relations";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime } from "./types";

export function attachCameraSync(runtime: ThreeRuntime): void {
  const cameraQuery = queryRuntime([PrimaryCamera, CameraFollow, CameraBounds, RuntimeFlags]);
  const cameraOffset = new Vector3(...runtime.spatialProfile.cameraOffset);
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
        const secondaryAxis = runtime.spatialProfile.planeYAxis;
        const currentValue = getAxisValue(cameraTarget, secondaryAxis);
        setAxisValue(
          cameraTarget,
          secondaryAxis,
          clampAxis(
            currentValue,
            getAxisMin(entity, secondaryAxis),
            getAxisMax(entity, secondaryAxis),
          ),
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

function clampAxis(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getAxisMin(entity: number, axis: "x" | "y" | "z"): number {
  switch (axis) {
    case "x":
      return CameraBounds.minX[entity];
    case "y":
      return CameraBounds.minY[entity];
    case "z":
      return CameraBounds.minZ[entity];
  }
}

function getAxisMax(entity: number, axis: "x" | "y" | "z"): number {
  switch (axis) {
    case "x":
      return CameraBounds.maxX[entity];
    case "y":
      return CameraBounds.maxY[entity];
    case "z":
      return CameraBounds.maxZ[entity];
  }
}

function getAxisValue(vector: Vector3, axis: "x" | "y" | "z"): number {
  return vector[axis];
}

function setAxisValue(vector: Vector3, axis: "x" | "y" | "z", value: number): void {
  vector[axis] = value;
}
