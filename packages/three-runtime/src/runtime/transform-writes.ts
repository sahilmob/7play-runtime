import { Position, Rotation, RuntimeFlags, Transform } from "./components/core";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime, ThreeRuntimeWorld } from "./types";
import { queryRuntime } from "./bitecs";

export function attachTransformWrites(runtime: ThreeRuntime): void {
  const transformQuery = queryRuntime([Transform, RuntimeFlags]);

  addFrameSystem(
    runtime,
    () => {
      const { movement, rotation } = runtime.world.transformWrites;

      for (const entity of transformQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
          movement.active[entity] = 0;
          movement.writer[entity] = undefined;
          rotation.active[entity] = 0;
          rotation.writer[entity] = undefined;
          continue;
        }

        if (movement.active[entity] === 1) {
          Position.x[entity] = movement.x[entity] ?? Position.x[entity];
          Position.y[entity] = movement.y[entity] ?? Position.y[entity];
          Position.z[entity] = movement.z[entity] ?? Position.z[entity];
          movement.active[entity] = 0;
          movement.writer[entity] = undefined;
        }

        if (rotation.active[entity] === 1) {
          Rotation.x[entity] = rotation.x[entity] ?? Rotation.x[entity];
          Rotation.y[entity] = rotation.y[entity] ?? Rotation.y[entity];
          Rotation.z[entity] = rotation.z[entity] ?? Rotation.z[entity];
          rotation.active[entity] = 0;
          rotation.writer[entity] = undefined;
        }
      }
    },
    800,
  );
}

export function attachTransformConflictDebug(runtime: ThreeRuntime): void {
  runtime.world.debug.transformConflicts = true;
}

export function stageRuntimeEntityMovement(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
  writer: string,
): void {
  if (entity == null) {
    return;
  }
  const movement = world.transformWrites.movement;
  assertTransformConflict(world, "movement", entity, movement.writer[entity], writer);
  movement.writer[entity] = writer;
  movement.active[entity] = 1;
  movement.x[entity] = x;
  movement.y[entity] = y;
  movement.z[entity] = z;
}

export function stageRuntimeEntityRotation(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
  writer: string,
): void {
  if (entity == null) {
    return;
  }
  const rotation = world.transformWrites.rotation;
  assertTransformConflict(world, "rotation", entity, rotation.writer[entity], writer);
  rotation.writer[entity] = writer;
  rotation.active[entity] = 1;
  rotation.x[entity] = x;
  rotation.y[entity] = y;
  rotation.z[entity] = z;
}

export function moveRuntimeEntityTo(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  stageRuntimeEntityMovement(world, entity, x, y, z, "manual");
}

export function moveRuntimeEntityBy(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  if (entity == null) {
    return;
  }
  const base = resolveMovementBase(world, entity, "manual");
  stageRuntimeEntityMovement(world, entity, base.x + x, base.y + y, base.z + z, "manual");
}

export function rotateRuntimeEntityTo(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  stageRuntimeEntityRotation(world, entity, x, y, z, "manual");
}

export function rotateRuntimeEntityBy(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  if (entity == null) {
    return;
  }
  const base = resolveRotationBase(world, entity, "manual");
  stageRuntimeEntityRotation(world, entity, base.x + x, base.y + y, base.z + z, "manual");
}

function resolveMovementBase(
  world: ThreeRuntimeWorld,
  entity: number,
  writer: string,
): { x: number; y: number; z: number } {
  const movement = world.transformWrites.movement;
  if (movement.active[entity] === 1 && movement.writer[entity] === writer) {
    return {
      x: movement.x[entity] ?? Position.x[entity] ?? 0,
      y: movement.y[entity] ?? Position.y[entity] ?? 0,
      z: movement.z[entity] ?? Position.z[entity] ?? 0,
    };
  }
  return {
    x: Position.x[entity] ?? 0,
    y: Position.y[entity] ?? 0,
    z: Position.z[entity] ?? 0,
  };
}

function resolveRotationBase(
  world: ThreeRuntimeWorld,
  entity: number,
  writer: string,
): { x: number; y: number; z: number } {
  const rotation = world.transformWrites.rotation;
  if (rotation.active[entity] === 1 && rotation.writer[entity] === writer) {
    return {
      x: rotation.x[entity] ?? Rotation.x[entity] ?? 0,
      y: rotation.y[entity] ?? Rotation.y[entity] ?? 0,
      z: rotation.z[entity] ?? Rotation.z[entity] ?? 0,
    };
  }
  return {
    x: Rotation.x[entity] ?? 0,
    y: Rotation.y[entity] ?? 0,
    z: Rotation.z[entity] ?? 0,
  };
}

function assertTransformConflict(
  world: ThreeRuntimeWorld,
  channel: "movement" | "rotation",
  entity: number,
  currentWriter: string | undefined,
  nextWriter: string,
): void {
  if (!world.debug.transformConflicts) {
    return;
  }
  if (!currentWriter || currentWriter === nextWriter) {
    return;
  }
  throw new Error(
    `${channel} write conflict on entity ${entity}: ${currentWriter} vs ${nextWriter}`,
  );
}
