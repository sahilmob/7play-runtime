import { Box3, Raycaster, Vector2, Vector3, type Intersection, type Object3D } from "three";
import { OwnedInstance } from "./components/instances";
import { Position, Raycastable, RuntimeFlags } from "./components/core";
import { Anchor, Overlay, Size, Space } from "./components/overlay";
import { getRuntimeObject3D } from "./core";
import type { ThreeRuntime } from "./types";
import { hasRuntimeComponent } from "./bitecs";
import { resolveRuntimeString } from "./string-table";

export type PointerRaycastHelpers = {
  pointer: Vector2;
  raycaster: Raycaster;
  screenToNdc(event: PointerEvent): Vector2;
  setRayFromEvent(event: PointerEvent): void;
  eventHitsEntity(event: PointerEvent, entity: number): boolean;
};

export type RuntimeRaycastQuery = {
  origin: Vector3;
  direction: Vector3;
  maxDistance?: number;
};

export type RuntimeRaycastHit = {
  distance: number;
  itemIndex: number;
  key?: string;
  point: Vector3;
  target: number;
  template?: string;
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
    if (hasRuntimeComponent(runtime.world, entity, Space)) {
      if (
        RuntimeFlags.alive[entity] !== 1 ||
        RuntimeFlags.active[entity] !== 1 ||
        RuntimeFlags.visible[entity] !== 1 ||
        Overlay.screen[entity] !== 1
      )
        return false;
      const rect = runtime.renderer.domElement.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const width = Size.width[entity];
      const height = Size.height[entity];
      const left = Position.x[entity] - width * Anchor.x[entity];
      const top = Position.y[entity] - height * Anchor.y[entity];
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

export function raycastRuntimeEntities(
  runtime: ThreeRuntime,
  query: RuntimeRaycastQuery,
): RuntimeRaycastHit[] {
  const { origin, direction, maxDistance } = query;
  const axisX = runtime.spatialProfile.planeXAxis;
  const axisY = runtime.spatialProfile.planeYAxis;
  const depthAxis = runtime.spatialProfile.depthAxis;
  const dirX = getAxisValue(direction, axisX);
  const dirY = getAxisValue(direction, axisY);
  const length = Math.hypot(dirX, dirY);
  if (length <= 1e-6) {
    return [];
  }

  const normalX = dirX / length;
  const normalY = dirY / length;
  const bounds = new Box3();
  const hits: RuntimeRaycastHit[] = [];

  for (const entity of runtime.world.registry.objects.keys()) {
    const object = getRuntimeObject3D(runtime, entity);
    if (
      !object ||
      RuntimeFlags.alive[entity] !== 1 ||
      RuntimeFlags.active[entity] !== 1 ||
      RuntimeFlags.visible[entity] !== 1 ||
      !hasRuntimeComponent(runtime.world, entity, Raycastable)
    ) {
      continue;
    }

    object.updateWorldMatrix(true, true);
    setBoundsFromSpatialObject(bounds, object);
    if (bounds.isEmpty()) {
      continue;
    }

    const hit = intersectPlaneRayBox(
      getAxisValue(origin, axisX),
      getAxisValue(origin, axisY),
      normalX,
      normalY,
      bounds,
      axisX,
      axisY,
    );
    if (!hit) {
      continue;
    }
    if (maxDistance !== undefined && hit.distance > maxDistance) {
      continue;
    }

    const key = hasRuntimeComponent(runtime.world, entity, OwnedInstance)
      ? resolveRuntimeString(runtime.world, OwnedInstance.key[entity])
      : undefined;
    const template = hasRuntimeComponent(runtime.world, entity, OwnedInstance)
      ? resolveRuntimeString(runtime.world, OwnedInstance.template[entity])
      : undefined;

    hits.push({
      target: entity,
      distance: hit.distance,
      point: createPlanePoint(origin, axisX, axisY, depthAxis, hit.pointX, hit.pointY),
      key,
      itemIndex:
        runtime.world.metadata.collectionItemIndexes?.[entity] ??
        (key ? (parseRepeatedRenderItemIndex(key) ?? -1) : -1),
      template,
    });
  }

  hits.sort((left, right) => left.distance - right.distance || left.target - right.target);
  return hits;
}

export function createEntityOverlapChecker(
  runtime: ThreeRuntime,
): (left: number, right: number) => boolean {
  const leftOverlapBox = new Box3();
  const rightOverlapBox = new Box3();
  const axisX = runtime.spatialProfile.planeXAxis;
  const axisY = runtime.spatialProfile.planeYAxis;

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
    return intersectsPlane(leftOverlapBox, rightOverlapBox, axisX, axisY);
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

function intersectPlaneRayBox(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  box: Box3,
  axisX: "x" | "y" | "z",
  axisY: "x" | "y" | "z",
): { distance: number; pointX: number; pointY: number } | null {
  let tMin = -Infinity;
  let tMax = Infinity;

  const xHit = intersectPlaneAxis(
    originX,
    dirX,
    getAxisValue(box.min, axisX),
    getAxisValue(box.max, axisX),
  );
  if (!xHit) {
    return null;
  }
  tMin = Math.max(tMin, xHit.near);
  tMax = Math.min(tMax, xHit.far);
  if (tMin > tMax) {
    return null;
  }

  const yHit = intersectPlaneAxis(
    originY,
    dirY,
    getAxisValue(box.min, axisY),
    getAxisValue(box.max, axisY),
  );
  if (!yHit) {
    return null;
  }
  tMin = Math.max(tMin, yHit.near);
  tMax = Math.min(tMax, yHit.far);
  if (tMin > tMax) {
    return null;
  }

  const distance = tMin >= 0 ? tMin : tMax >= 0 ? tMax : undefined;
  if (distance === undefined) {
    return null;
  }

  return {
    distance,
    pointX: originX + dirX * distance,
    pointY: originY + dirY * distance,
  };
}

function intersectPlaneAxis(
  origin: number,
  direction: number,
  min: number,
  max: number,
): { near: number; far: number } | null {
  if (Math.abs(direction) <= 1e-6) {
    return origin >= min && origin <= max ? { near: -Infinity, far: Infinity } : null;
  }

  const first = (min - origin) / direction;
  const second = (max - origin) / direction;
  return {
    near: Math.min(first, second),
    far: Math.max(first, second),
  };
}

function parseRepeatedRenderItemIndex(key: string): number | undefined {
  const separator = key.lastIndexOf(":");
  if (separator < 0 || separator === key.length - 1) {
    return undefined;
  }

  const parsed = Number(key.slice(separator + 1));
  return Number.isInteger(parsed) ? parsed : undefined;
}

function intersectsPlane(
  left: Box3,
  right: Box3,
  axisX: "x" | "y" | "z",
  axisY: "x" | "y" | "z",
): boolean {
  return (
    getAxisValue(left.min, axisX) <= getAxisValue(right.max, axisX) &&
    getAxisValue(left.max, axisX) >= getAxisValue(right.min, axisX) &&
    getAxisValue(left.min, axisY) <= getAxisValue(right.max, axisY) &&
    getAxisValue(left.max, axisY) >= getAxisValue(right.min, axisY)
  );
}

function getAxisValue(vector: Vector3, axis: "x" | "y" | "z"): number {
  return vector[axis];
}

function setAxisValue(vector: Vector3, axis: "x" | "y" | "z", value: number): void {
  vector[axis] = value;
}

function createPlanePoint(
  origin: Vector3,
  axisX: "x" | "y" | "z",
  axisY: "x" | "y" | "z",
  depthAxis: "x" | "y" | "z",
  pointX: number,
  pointY: number,
): Vector3 {
  const point = new Vector3(origin.x, origin.y, origin.z);
  setAxisValue(point, axisX, pointX);
  setAxisValue(point, axisY, pointY);
  setAxisValue(point, depthAxis, getAxisValue(origin, depthAxis));
  return point;
}
