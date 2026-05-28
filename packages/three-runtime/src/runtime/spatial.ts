import { Box3, Raycaster, Vector2, Vector3, type Intersection, type Object3D } from "three";
import { isRuntimeEntityClaimed } from "./claim";
import { OwnedInstance } from "./components/instances";
import { Position, Raycastable, Rotation, RuntimeFlags, Scale } from "./components/core";
import { Anchor, Overlay, Size, Space } from "./components/overlay";
import { getRuntimeObject3D } from "./core";
import type { ThreeRuntime } from "./types";
import { hasRuntimeComponent } from "./bitecs";
import { resolveRuntimeString } from "./string-table";
import { toRadians } from "../lib/helpers";

export type PointerRaycastHelpers = {
  pointer: Vector2;
  raycaster: Raycaster;
  setRayFromScreen(screenX: number, screenY: number): void;
};

export type RuntimeRaycastQuery = {
  origin: Vector3;
  direction: Vector3;
  maxDistance?: number;
  filters?: {
    excludeClaimedIn?: string;
  };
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

  const setRayFromScreen = (screenX: number, screenY: number) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    pointer.set((screenX / rect.width) * 2 - 1, -(screenY / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, runtime.camera);
  };

  return {
    pointer,
    raycaster,
    setRayFromScreen,
  };
}

export function pointerHitsRuntimeEntity(runtime: ThreeRuntime, entity: number): boolean {
  const helpers = createPointerRaycastHelpers(runtime);
  const screenX = runtime.world.input.pointerScreenX;
  const screenY = runtime.world.input.pointerScreenY;
  if (hasRuntimeComponent(runtime.world, entity, Space)) {
    if (
      RuntimeFlags.alive[entity] !== 1 ||
      RuntimeFlags.active[entity] !== 1 ||
      RuntimeFlags.visible[entity] !== 1 ||
      Overlay.screen[entity] !== 1
    ) {
      return false;
    }
    const width = Size.width[entity];
    const height = Size.height[entity];
    const left = Position.x[entity] - width * Anchor.x[entity];
    const top = Position.y[entity] - height * Anchor.y[entity];
    return screenX >= left && screenX <= left + width && screenY >= top && screenY <= top + height;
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
  syncSpatialObjectTransform(runtime, entity, object);
  helpers.pointer.set(0, 0);
  const rect = runtime.renderer.domElement.getBoundingClientRect();
  helpers.raycaster.setFromCamera(
    new Vector2((screenX / rect.width) * 2 - 1, -(screenY / rect.height) * 2 + 1),
    runtime.camera,
  );
  const hits: Intersection[] = helpers.raycaster.intersectObject(object, true);
  return hits.length > 0;
}

export function raycastRuntimeEntities(
  runtime: ThreeRuntime,
  query: RuntimeRaycastQuery,
): RuntimeRaycastHit[] {
  const { origin, direction, maxDistance, filters } = query;
  const dirX = direction.x;
  const dirY = direction.y;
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

    syncSpatialObjectTransform(runtime, entity, object);
    setBoundsFromSpatialObject(bounds, object);
    if (bounds.isEmpty()) {
      continue;
    }

    const hit = intersectPlaneRayBox(origin.x, origin.y, normalX, normalY, bounds);
    if (!hit) {
      continue;
    }
    if (maxDistance !== undefined && hit.distance > maxDistance) {
      continue;
    }
    if (
      filters?.excludeClaimedIn &&
      isRuntimeEntityClaimed(runtime.world, entity, filters.excludeClaimedIn)
    ) {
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
      point: new Vector3(hit.pointX, hit.pointY, origin.z),
      key,
      itemIndex:
        runtime.world.metadata.runtimeObjectIndexes?.[entity] ??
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

    syncSpatialObjectTransform(runtime, left, leftObject);
    syncSpatialObjectTransform(runtime, right, rightObject);
    setBoundsFromSpatialObject(leftOverlapBox, leftObject);
    setBoundsFromSpatialObject(rightOverlapBox, rightObject);
    return intersectsPlane(leftOverlapBox, rightOverlapBox);
  };
}

function syncSpatialObjectTransform(runtime: ThreeRuntime, entity: number, object: Object3D): void {
  const movement = runtime.world.transformWrites.movement;
  const rotation = runtime.world.transformWrites.rotation;
  object.position.set(
    movement.active[entity] === 1
      ? (movement.x[entity] ?? Position.x[entity] ?? 0)
      : (Position.x[entity] ?? 0),
    movement.active[entity] === 1
      ? (movement.y[entity] ?? Position.y[entity] ?? 0)
      : (Position.y[entity] ?? 0),
    movement.active[entity] === 1
      ? (movement.z[entity] ?? Position.z[entity] ?? 0)
      : (Position.z[entity] ?? 0),
  );
  object.rotation.set(
    toRadians(
      rotation.active[entity] === 1
        ? (rotation.x[entity] ?? Rotation.x[entity] ?? 0)
        : (Rotation.x[entity] ?? 0),
    ),
    toRadians(
      rotation.active[entity] === 1
        ? (rotation.y[entity] ?? Rotation.y[entity] ?? 0)
        : (Rotation.y[entity] ?? 0),
    ),
    toRadians(
      rotation.active[entity] === 1
        ? (rotation.z[entity] ?? Rotation.z[entity] ?? 0)
        : (Rotation.z[entity] ?? 0),
    ),
  );
  object.scale.set(Scale.x[entity], Scale.y[entity], Scale.z[entity]);
  object.visible = RuntimeFlags.visible[entity] === 1;
  object.updateWorldMatrix(true, true);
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
): { distance: number; pointX: number; pointY: number } | null {
  let tMin = -Infinity;
  let tMax = Infinity;

  const xHit = intersectPlaneAxis(originX, dirX, box.min.x, box.max.x);
  if (!xHit) {
    return null;
  }
  tMin = Math.max(tMin, xHit.near);
  tMax = Math.min(tMax, xHit.far);
  if (tMin > tMax) {
    return null;
  }

  const yHit = intersectPlaneAxis(originY, dirY, box.min.y, box.max.y);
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

function intersectsPlane(left: Box3, right: Box3): boolean {
  return (
    left.min.x <= right.max.x &&
    left.max.x >= right.min.x &&
    left.min.y <= right.max.y &&
    left.max.y >= right.min.y
  );
}
