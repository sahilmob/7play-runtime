import type { ThreeRuntime } from "./types";
import { Position, Rotation, RuntimeFlags } from "./components/core";
import { JoystickControl, JoystickState } from "./components/controller";
import { CameraBounds } from "./components/camera";
import { PathFollow } from "./components/path";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { hasRuntimeComponent, queryRuntime } from "./bitecs";
import { getPrimaryCameraEntity } from "./core";
import { stopRuntimePath } from "./path-follow";
import {
  claimMovementAuthority,
  claimRotationAuthority,
  MOVEMENT_AUTHORITY_CONTROLLER,
  ROTATION_AUTHORITY_CONTROLLER,
  releaseMovementAuthority,
  releaseRotationAuthority,
} from "./transform-authority";

const JOYSTICK_DEADZONE = 0.18;
const MOVE_ACCELERATION = 11;
const MOVE_DECELERATION = 16;
const TURN_SPEED = 320;
const MIN_TURN_SPEED_FACTOR = 0.22;
const MOVING_SPEED_EPSILON = 0.08;
const DEG_TO_RAD = Math.PI / 180;

export function attachController(runtime: ThreeRuntime): void {
  const controlledQuery = queryRuntime([JoystickControl, RuntimeFlags]);
  const pressedKeys = new Set<string>();
  let hasKeyboardInput = false;

  const setMoveIntent = (x: number, y: number) => {
    runtime.world.input.moveX = x;
    runtime.world.input.moveY = y;
    runtime.world.input.moveActive = Math.hypot(x, y) > JOYSTICK_DEADZONE;
  };

  const updateKeyboardIntent = () => {
    const moveX =
      (pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight") ? 1 : 0) -
      (pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft") ? 1 : 0);
    const moveY =
      (pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp") ? 1 : 0) -
      (pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown") ? 1 : 0);
    hasKeyboardInput = moveX !== 0 || moveY !== 0;
    if (!hasKeyboardInput && !runtime.world.input.pointerDown) {
      setMoveIntent(0, 0);
      return;
    }
    if (hasKeyboardInput) {
      const magnitude = Math.hypot(moveX, moveY) || 1;
      setMoveIntent(moveX / magnitude, moveY / magnitude);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (
      !["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(
        event.code,
      )
    ) {
      return;
    }
    pressedKeys.add(event.code);
    updateKeyboardIntent();
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    if (pressedKeys.delete(event.code)) {
      updateKeyboardIntent();
    }
  };

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  addRuntimeCleanup(runtime, () => {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    setMoveIntent(0, 0);
  });

  addFrameSystem(
    runtime,
    () => {
      const inputX = runtime.world.input.moveX;
      const inputY = runtime.world.input.moveY;
      const inputMagnitude = Math.min(1, Math.hypot(inputX, inputY));
      const steering = runtime.world.input.moveActive && inputMagnitude > JOYSTICK_DEADZONE;
      const dt = runtime.world.time.delta;
      const cameraEntity = getPrimaryCameraEntity(runtime);
      const clampToCameraBounds =
        cameraEntity !== undefined && CameraBounds.enabled[cameraEntity] === 1
          ? {
              minX: CameraBounds.minX[cameraEntity],
              maxX: CameraBounds.maxX[cameraEntity],
              minY: CameraBounds.minY[cameraEntity],
              maxY: CameraBounds.maxY[cameraEntity],
            }
          : undefined;

      for (const entity of controlledQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
          continue;
        }

        const maxSpeed = JoystickControl.speed[entity];
        let currentSpeed = JoystickState.speed[entity] || 0;
        const rotationAxis = runtime.spatialProfile.rotationAxis;
        let heading =
          rotationAxis === "x"
            ? Rotation.x[entity]
            : rotationAxis === "y"
              ? Rotation.y[entity]
              : Rotation.z[entity];
        if (steering) {
          if (
            hasRuntimeComponent(runtime.world, entity, PathFollow) &&
            PathFollow.active[entity] === 1
          ) {
            stopRuntimePath(runtime.world, entity);
          }
          const desiredHeading = Math.atan2(inputX, inputY) * (180 / Math.PI);
          const headingDelta = normalizeAngle(desiredHeading - heading);
          const nextHeadingDelta = clamp(headingDelta, -TURN_SPEED * dt, TURN_SPEED * dt);
          heading += nextHeadingDelta;
          claimRotationAuthority(
            runtime.world,
            entity,
            ROTATION_AUTHORITY_CONTROLLER,
            rotationAxis === "x" ? heading : 0,
            rotationAxis === "y" ? heading : 0,
            rotationAxis === "z" ? heading : 0,
          );

          const turnAlignment = Math.max(
            MIN_TURN_SPEED_FACTOR,
            Math.cos(Math.min(Math.abs(headingDelta), 90) * DEG_TO_RAD),
          );
          const targetSpeed = maxSpeed * inputMagnitude * turnAlignment;
          currentSpeed = approach(currentSpeed, targetSpeed, MOVE_ACCELERATION * dt);
        } else {
          releaseRotationAuthority(runtime.world, entity, ROTATION_AUTHORITY_CONTROLLER);
          currentSpeed = approach(currentSpeed, 0, MOVE_DECELERATION * dt);
        }

        if (currentSpeed > 0) {
          const headingRadians = heading * DEG_TO_RAD;
          let nextX = Position.x[entity] + Math.sin(headingRadians) * currentSpeed * dt;
          let nextY = Position.y[entity] + Math.cos(headingRadians) * currentSpeed * dt;
          const nextZ = Position.z[entity];
          if (clampToCameraBounds) {
            nextX = clamp(nextX, clampToCameraBounds.minX, clampToCameraBounds.maxX);
            nextY = clamp(nextY, clampToCameraBounds.minY, clampToCameraBounds.maxY);
          }
          claimMovementAuthority(
            runtime.world,
            entity,
            MOVEMENT_AUTHORITY_CONTROLLER,
            nextX,
            nextY,
            nextZ,
          );
        } else {
          releaseMovementAuthority(runtime.world, entity, MOVEMENT_AUTHORITY_CONTROLLER);
        }

        JoystickState.speed[entity] = currentSpeed;
        JoystickState.active[entity] = currentSpeed > MOVING_SPEED_EPSILON ? 1 : 0;
      }
    },
    300,
  );
}

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) {
    return Math.min(target, current + maxDelta);
  }
  return Math.max(target, current - maxDelta);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeAngle(angle: number): number {
  if (angle > 180 || angle < -180) {
    angle = ((((angle + 180) % 360) + 360) % 360) - 180;
  }
  return angle;
}
