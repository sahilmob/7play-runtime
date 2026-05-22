import { Box3, Raycaster, Vector2, type Intersection, type Object3D } from "three";
import { RuntimeFlags } from "./components/core";
import { ScreenRect, ScreenSpace } from "./components/screen";
import { getRuntimeObject3D } from "./core";
import type { ThreeRuntime } from "./types";
import { hasRuntimeComponent } from "./bitecs";

export type PointerRaycastHelpers = {
  pointer: Vector2;
  raycaster: Raycaster;
  screenToNdc(event: PointerEvent): Vector2;
  setRayFromEvent(event: PointerEvent): void;
  eventHitsEntity(event: PointerEvent, entity: number): boolean;
};

export function createPointerRaycastHelpers(runtime: ThreeRuntime): PointerRaycastHelpers {
  const raycaster = new Raycaster();
  raycaster.firstHitOnly = true;
  const pointer = new Vector2();

  const screenToNdc = (event: PointerEvent) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    return new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };

  const setRayFromEvent = (event: PointerEvent) => {
    pointer.copy(screenToNdc(event));
    raycaster.setFromCamera(pointer, runtime.camera);
  };

  const eventHitsEntity = (event: PointerEvent, entity: number) => {
    if (hasRuntimeComponent(runtime.world, entity, ScreenSpace)) {
      if (
        RuntimeFlags.alive[entity] !== 1 ||
        RuntimeFlags.active[entity] !== 1 ||
        RuntimeFlags.visible[entity] !== 1
      )
        return false;
      const rect = runtime.renderer.domElement.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const width = ScreenRect.width[entity];
      const height = ScreenRect.height[entity];
      const left = ScreenRect.x[entity] - width * ScreenRect.anchorX[entity];
      const top = ScreenRect.y[entity] - height * ScreenRect.anchorY[entity];
      return localX >= left && localX <= left + width && localY >= top && localY <= top + height;
    }
    const object = getRuntimeObject3D(runtime, entity);
    if (
      !object ||
      RuntimeFlags.alive[entity] !== 1 ||
      RuntimeFlags.active[entity] !== 1 ||
      RuntimeFlags.visible[entity] !== 1
    ) {
      return false;
    }
    setRayFromEvent(event);
    const hits: Intersection[] = raycaster.intersectObject(object, true);
    return hits.length > 0;
  };

  return {
    pointer,
    raycaster,
    screenToNdc,
    setRayFromEvent,
    eventHitsEntity,
  };
}

export function createEntityOverlapChecker(
  runtime: ThreeRuntime,
): (left: number, right: number) => boolean {
  const leftOverlapBox = new Box3();
  const rightOverlapBox = new Box3();

  return (left: number, right: number) => {
    const leftObject = getRuntimeObject3D(runtime, left);
    const rightObject = getRuntimeObject3D(runtime, right);
    if (
      !leftObject ||
      !rightObject ||
      RuntimeFlags.alive[left] !== 1 ||
      RuntimeFlags.alive[right] !== 1 ||
      RuntimeFlags.active[left] !== 1 ||
      RuntimeFlags.active[right] !== 1 ||
      RuntimeFlags.visible[left] !== 1 ||
      RuntimeFlags.visible[right] !== 1
    ) {
      return false;
    }

    leftObject.updateWorldMatrix(true, true);
    rightObject.updateWorldMatrix(true, true);
    setBoundsFromSpatialObject(leftOverlapBox, leftObject);
    setBoundsFromSpatialObject(rightOverlapBox, rightObject);
    return intersectsGroundPlane(leftOverlapBox, rightOverlapBox);
  };
}

function setBoundsFromSpatialObject(box: Box3, object: Object3D): void {
  box.makeEmpty();
  object.traverse((child) => {
    if (child.userData.__7playIgnoreSpatial) {
      return;
    }
    box.expandByObject(child, false);
  });
}

function intersectsGroundPlane(left: Box3, right: Box3): boolean {
  return (
    left.min.x <= right.max.x &&
    left.max.x >= right.min.x &&
    left.min.z <= right.max.z &&
    left.max.z >= right.min.z
  );
}
