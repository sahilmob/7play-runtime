import { Position, Rotation, RuntimeFlags, Transform } from "./components/core";
import { addFrameSystem } from "./systems";
import type { ThreeRuntime, ThreeRuntimeWorld } from "./types";
import { queryRuntime } from "./bitecs";

export const MOVEMENT_AUTHORITY_MANUAL = 1;
export const MOVEMENT_AUTHORITY_DRAG = 2;
export const MOVEMENT_AUTHORITY_CONTROLLER = 3;
export const MOVEMENT_AUTHORITY_PATH_FOLLOW = 4;

export const ROTATION_AUTHORITY_MANUAL = 1;
export const ROTATION_AUTHORITY_DRAG = 2;
export const ROTATION_AUTHORITY_CONTROLLER = 3;
export const ROTATION_AUTHORITY_PATH_FOLLOW = 4;

export function attachTransformAuthority(runtime: ThreeRuntime): void {
  const transformQuery = queryRuntime([Transform, RuntimeFlags]);

  addFrameSystem(
    runtime,
    () => {
      const { movement, rotation } = runtime.world.authority;

      for (const entity of transformQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
          movement.active[entity] = 0;
          rotation.active[entity] = 0;
          continue;
        }

        if (movement.active[entity] === 1) {
          Position.x[entity] = movement.x[entity] ?? Position.x[entity];
          Position.y[entity] = movement.y[entity] ?? Position.y[entity];
          Position.z[entity] = movement.z[entity] ?? Position.z[entity];
          movement.active[entity] = 0;
        }

        if (rotation.active[entity] === 1) {
          Rotation.x[entity] = rotation.x[entity] ?? Rotation.x[entity];
          Rotation.y[entity] = rotation.y[entity] ?? Rotation.y[entity];
          Rotation.z[entity] = rotation.z[entity] ?? Rotation.z[entity];
          rotation.active[entity] = 0;
        }
      }
    },
    800,
  );
}

export function claimMovementAuthority(
  world: ThreeRuntimeWorld,
  entity: number,
  owner: number,
  x: number,
  y: number,
  z: number,
): void {
  const movement = world.authority.movement;
  if (movement.active[entity] === 1 && movement.owner[entity] !== owner) {
    throw new Error(
      `Movement authority conflict on entity ${entity}: ${movement.owner[entity]} vs ${owner}`,
    );
  }
  movement.owner[entity] = owner;
  movement.active[entity] = 1;
  movement.x[entity] = x;
  movement.y[entity] = y;
  movement.z[entity] = z;
}

export function releaseMovementAuthority(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  owner: number,
): void {
  if (entity == null) {
    return;
  }
  const movement = world.authority.movement;
  if (movement.owner[entity] !== owner) {
    return;
  }
  movement.active[entity] = 0;
  movement.owner[entity] = 0;
}

export function claimRotationAuthority(
  world: ThreeRuntimeWorld,
  entity: number,
  owner: number,
  x: number,
  y: number,
  z: number,
): void {
  const rotation = world.authority.rotation;
  if (rotation.active[entity] === 1 && rotation.owner[entity] !== owner) {
    throw new Error(
      `Rotation authority conflict on entity ${entity}: ${rotation.owner[entity]} vs ${owner}`,
    );
  }
  rotation.owner[entity] = owner;
  rotation.active[entity] = 1;
  rotation.x[entity] = x;
  rotation.y[entity] = y;
  rotation.z[entity] = z;
}

export function releaseRotationAuthority(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  owner: number,
): void {
  if (entity == null) {
    return;
  }
  const rotation = world.authority.rotation;
  if (rotation.owner[entity] !== owner) {
    return;
  }
  rotation.active[entity] = 0;
  rotation.owner[entity] = 0;
}

export function moveRuntimeEntityTo(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  if (entity == null) {
    return;
  }
  claimMovementAuthority(world, entity, MOVEMENT_AUTHORITY_MANUAL, x, y, z);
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
  const base = resolveMovementBase(world, entity, MOVEMENT_AUTHORITY_MANUAL);
  claimMovementAuthority(
    world,
    entity,
    MOVEMENT_AUTHORITY_MANUAL,
    base.x + x,
    base.y + y,
    base.z + z,
  );
}

export function rotateRuntimeEntityTo(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  x: number,
  y: number,
  z: number,
): void {
  if (entity == null) {
    return;
  }
  claimRotationAuthority(world, entity, ROTATION_AUTHORITY_MANUAL, x, y, z);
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
  const base = resolveRotationBase(world, entity, ROTATION_AUTHORITY_MANUAL);
  claimRotationAuthority(
    world,
    entity,
    ROTATION_AUTHORITY_MANUAL,
    base.x + x,
    base.y + y,
    base.z + z,
  );
}

function resolveMovementBase(
  world: ThreeRuntimeWorld,
  entity: number,
  owner: number,
): { x: number; y: number; z: number } {
  const movement = world.authority.movement;
  if (movement.active[entity] === 1 && movement.owner[entity] === owner) {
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
  owner: number,
): { x: number; y: number; z: number } {
  const rotation = world.authority.rotation;
  if (rotation.active[entity] === 1 && rotation.owner[entity] === owner) {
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
