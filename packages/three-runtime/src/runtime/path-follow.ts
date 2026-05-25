import { Vector3 } from "three";
import { Rotation, RuntimeFlags } from "./components/core";
import { PathFollow } from "./components/path";
import { addFrameSystem } from "./systems";
import type {
  RuntimePathDefinition,
  RuntimePathPoint,
  RuntimePathSample,
  ThreeRuntime,
  ThreeRuntimeWorld,
} from "./types";
import { queryRuntime } from "./bitecs";
import {
  claimMovementAuthority,
  claimRotationAuthority,
  MOVEMENT_AUTHORITY_PATH_FOLLOW,
  releaseMovementAuthority,
  releaseRotationAuthority,
  ROTATION_AUTHORITY_PATH_FOLLOW,
} from "./transform-authority";

const ZERO_PATH_SAMPLE: RuntimePathSample = {
  x: 0,
  y: 0,
  z: 0,
  heading: 0,
  segment: 0,
  distance: 0,
  progress: 0,
  completed: false,
};

export function attachPathFollow(runtime: ThreeRuntime): void {
  const pathQuery = queryRuntime([PathFollow, RuntimeFlags]);

  addFrameSystem(
    runtime,
    () => {
      for (const entity of pathQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
          releasePathAuthority(runtime.world, entity);
          continue;
        }

        const definition = getRuntimePathDefinition(runtime.world, PathFollow.pathId[entity]);
        if (!definition) {
          releasePathAuthority(runtime.world, entity);
          continue;
        }

        if (PathFollow.active[entity] !== 1) {
          releasePathAuthority(runtime.world, entity);
          continue;
        }

        const maxDistance = definition.totalLength;
        const nextDistance =
          maxDistance <= 0
            ? 0
            : Math.min(
                PathFollow.distance[entity] + PathFollow.speed[entity] * runtime.world.time.delta,
                maxDistance,
              );
        PathFollow.distance[entity] = nextDistance;

        const sample = sampleRuntimePath(
          definition,
          PathFollow.distance[entity],
          PathFollow.offsetX[entity],
          PathFollow.offsetY[entity],
          PathFollow.offsetZ[entity],
        );

        PathFollow.sampleX[entity] = sample.x;
        PathFollow.sampleY[entity] = sample.y;
        PathFollow.sampleZ[entity] = sample.z;
        PathFollow.heading[entity] = sample.heading;
        PathFollow.segment[entity] = sample.segment;
        PathFollow.progress[entity] = sample.progress;
        claimMovementAuthority(
          runtime.world,
          entity,
          MOVEMENT_AUTHORITY_PATH_FOLLOW,
          sample.x,
          sample.y,
          sample.z,
        );

        if (PathFollow.orient[entity] === 1) {
          claimRotationAuthority(
            runtime.world,
            entity,
            ROTATION_AUTHORITY_PATH_FOLLOW,
            Rotation.x[entity],
            Rotation.y[entity],
            sample.heading,
          );
        } else {
          releaseRotationAuthority(runtime.world, entity, ROTATION_AUTHORITY_PATH_FOLLOW);
        }

        const completed = sample.completed && PathFollow.loop[entity] !== 1;
        PathFollow.completed[entity] = completed ? 1 : 0;
        if (completed) {
          PathFollow.active[entity] = 0;
        } else if (
          PathFollow.loop[entity] === 1 &&
          definition.totalLength > 0 &&
          PathFollow.distance[entity] >= definition.totalLength
        ) {
          PathFollow.distance[entity] = 0;
        }
      }
    },
    100,
  );
}

export function registerRuntimePath(
  world: ThreeRuntimeWorld,
  rawPoints: ArrayLike<{ x?: number; y?: number; z?: number }>,
): number {
  const points = Array.from(rawPoints, normalizeRuntimePathPoint);
  const signature = JSON.stringify(points);
  const existing = world.metadata.pathIds.get(signature);
  if (existing !== undefined) {
    return existing;
  }

  const definition = createRuntimePathDefinition(points);
  const id = world.metadata.pathDefinitions.length + 1;
  world.metadata.pathDefinitions[id] = definition;
  world.metadata.pathIds.set(signature, id);
  return id;
}

export function startRuntimePath(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  progress = 0,
): void {
  if (entity == null) {
    return;
  }
  PathFollow.distance[entity] = Math.max(0, progress);
  PathFollow.progress[entity] = 0;
  PathFollow.completed[entity] = 0;
  PathFollow.active[entity] = 1;
}

export function stopRuntimePath(world: ThreeRuntimeWorld, entity: number | null | undefined): void {
  if (entity == null) {
    return;
  }
  PathFollow.active[entity] = 0;
  releasePathAuthority(world, entity);
}

export function isRuntimePathActive(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): boolean {
  return entity != null && PathFollow.active[entity] === 1;
}

export function isRuntimePathComplete(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): boolean {
  return entity != null && PathFollow.completed[entity] === 1;
}

export function getRuntimePathHeading(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): number {
  return entity != null ? (PathFollow.heading[entity] ?? 0) : 0;
}

export function getRuntimePathSegment(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): number {
  return entity != null ? (PathFollow.segment[entity] ?? 0) : 0;
}

export function getRuntimePathPosition(
  _world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): Vector3 {
  if (entity == null) {
    return new Vector3();
  }
  return new Vector3(
    PathFollow.sampleX[entity] ?? 0,
    PathFollow.sampleY[entity] ?? 0,
    PathFollow.sampleZ[entity] ?? 0,
  );
}

function releasePathAuthority(world: ThreeRuntimeWorld, entity: number): void {
  releaseMovementAuthority(world, entity, MOVEMENT_AUTHORITY_PATH_FOLLOW);
  releaseRotationAuthority(world, entity, ROTATION_AUTHORITY_PATH_FOLLOW);
}

function getRuntimePathDefinition(
  world: ThreeRuntimeWorld,
  pathId: number | undefined,
): RuntimePathDefinition | undefined {
  if (!pathId) {
    return undefined;
  }
  return world.metadata.pathDefinitions[pathId];
}

function normalizeRuntimePathPoint(point: {
  x?: number;
  y?: number;
  z?: number;
}): RuntimePathPoint {
  return {
    x: point.x ?? 0,
    y: point.y ?? 0,
    z: point.z ?? 0,
  };
}

function createRuntimePathDefinition(points: RuntimePathPoint[]): RuntimePathDefinition {
  const normalizedPoints = points.length > 0 ? points : [{ x: 0, y: 0, z: 0 }];
  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let index = 0; index < normalizedPoints.length - 1; index += 1) {
    const start = normalizedPoints[index]!;
    const end = normalizedPoints[index + 1]!;
    const length = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
    segmentLengths.push(length);
    totalLength += length;
  }
  return {
    points: normalizedPoints,
    segmentLengths,
    totalLength,
  };
}

function sampleRuntimePath(
  definition: RuntimePathDefinition,
  requestedDistance: number,
  offsetX: number,
  offsetY: number,
  offsetZ: number,
): RuntimePathSample {
  if (definition.points.length === 0) {
    return ZERO_PATH_SAMPLE;
  }

  if (definition.points.length === 1 || definition.totalLength <= 0) {
    const point = definition.points[0]!;
    return {
      x: point.x + offsetX,
      y: point.y + offsetY,
      z: point.z + offsetZ,
      heading: 0,
      segment: 0,
      distance: 0,
      progress: 1,
      completed: true,
    };
  }

  const distance = Math.max(0, Math.min(requestedDistance, definition.totalLength));
  let traveled = 0;

  for (let segmentIndex = 0; segmentIndex < definition.segmentLengths.length; segmentIndex += 1) {
    const segmentLength = definition.segmentLengths[segmentIndex]!;
    const start = definition.points[segmentIndex]!;
    const end = definition.points[segmentIndex + 1]!;

    if (segmentLength <= 0) {
      traveled += segmentLength;
      continue;
    }

    if (
      distance <= traveled + segmentLength ||
      segmentIndex === definition.segmentLengths.length - 1
    ) {
      const segmentDistance = Math.max(0, Math.min(distance - traveled, segmentLength));
      const alpha = segmentDistance / segmentLength;
      const heading = Math.atan2(end.y - start.y, end.x - start.x) * (180 / Math.PI);
      return {
        x: start.x + (end.x - start.x) * alpha + offsetX,
        y: start.y + (end.y - start.y) * alpha + offsetY,
        z: start.z + (end.z - start.z) * alpha + offsetZ,
        heading,
        segment: segmentIndex,
        distance,
        progress: definition.totalLength > 0 ? distance / definition.totalLength : 1,
        completed: distance >= definition.totalLength,
      };
    }

    traveled += segmentLength;
  }

  const end = definition.points[definition.points.length - 1]!;
  const beforeEnd = definition.points[definition.points.length - 2] ?? end;
  return {
    x: end.x + offsetX,
    y: end.y + offsetY,
    z: end.z + offsetZ,
    heading: Math.atan2(end.y - beforeEnd.y, end.x - beforeEnd.x) * (180 / Math.PI),
    segment: Math.max(0, definition.points.length - 2),
    distance: definition.totalLength,
    progress: 1,
    completed: true,
  };
}
