import { Box3 } from "three";
import type { ThreeRuntime } from "./types";

export function attachOverlap(runtime: ThreeRuntime): void {
  const leftOverlapBox = new Box3();
  const rightOverlapBox = new Box3();

  runtime.entitiesOverlap = (left: number, right: number) => {
    const leftObject = runtime.object3D(left);
    const rightObject = runtime.object3D(right);
    if (
      !leftObject ||
      !rightObject ||
      runtime.RuntimeFlags.visible[left] !== 1 ||
      runtime.RuntimeFlags.visible[right] !== 1
    ) {
      return false;
    }

    leftObject.updateWorldMatrix(true, true);
    rightObject.updateWorldMatrix(true, true);
    leftOverlapBox.setFromObject(leftObject);
    rightOverlapBox.setFromObject(rightObject);
    return leftOverlapBox.intersectsBox(rightOverlapBox);
  };
}
