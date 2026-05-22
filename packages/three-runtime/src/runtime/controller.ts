import type { ThreeRuntime } from "./types";
import { Position, Rotation, RuntimeFlags } from "./components/core";
import { JoystickControl, JoystickState } from "./components/controller";
import { CameraBounds } from "./components/camera";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { queryRuntime } from "./bitecs";
import { getPrimaryCameraEntity } from "./core";

const JOYSTICK_DEADZONE = 0.18;
const MOVE_ACCELERATION = 11;
const MOVE_DECELERATION = 16;
const TURN_SPEED = 5.6;
const MIN_TURN_SPEED_FACTOR = 0.22;
const MOVING_SPEED_EPSILON = 0.08;

export function attachController(runtime: ThreeRuntime): void {
  const controlledQuery = queryRuntime([JoystickControl, RuntimeFlags]);
  const pressedKeys = new Set<string>();
  let hasKeyboardInput = false;

  const setMoveIntent = (x: number, z: number) => {
    runtime.world.input.moveX = x;
    runtime.world.input.moveZ = z;
    runtime.world.input.moveActive = Math.hypot(x, z) > JOYSTICK_DEADZONE;
  };

  const updateKeyboardIntent = () => {
    const moveX =
      (pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight") ? 1 : 0) -
      (pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft") ? 1 : 0);
    const moveZ =
      (pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown") ? 1 : 0) -
      (pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp") ? 1 : 0);
    hasKeyboardInput = moveX !== 0 || moveZ !== 0;
    if (!hasKeyboardInput && !runtime.world.input.pointerDown) {
      setMoveIntent(0, 0);
      return;
    }
    if (hasKeyboardInput) {
      const magnitude = Math.hypot(moveX, moveZ) || 1;
      setMoveIntent(moveX / magnitude, moveZ / magnitude);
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

  addFrameSystem(runtime, () => {
    const inputX = runtime.world.input.moveX;
    const inputZ = runtime.world.input.moveZ;
    const inputMagnitude = Math.min(1, Math.hypot(inputX, inputZ));
    const steering = runtime.world.input.moveActive && inputMagnitude > JOYSTICK_DEADZONE;
    const dt = runtime.world.time.delta;
    const cameraEntity = getPrimaryCameraEntity(runtime);
    const clampToCameraBounds =
      cameraEntity !== undefined && CameraBounds.enabled[cameraEntity] === 1
        ? {
            minX: CameraBounds.minX[cameraEntity],
            maxX: CameraBounds.maxX[cameraEntity],
            minZ: CameraBounds.minZ[cameraEntity],
            maxZ: CameraBounds.maxZ[cameraEntity],
          }
        : undefined;

    for (const entity of controlledQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
        continue;
      }

      const maxSpeed = JoystickControl.speed[entity];
      let currentSpeed = JoystickState.speed[entity] || 0;
      let heading = Rotation.y[entity];
      if (steering) {
        const desiredHeading = Math.atan2(inputX, inputZ);
        const headingDelta = normalizeAngle(desiredHeading - heading);
        const nextHeadingDelta = clamp(headingDelta, -TURN_SPEED * dt, TURN_SPEED * dt);
        heading += nextHeadingDelta;
        Rotation.y[entity] = heading;

        const turnAlignment = Math.max(
          MIN_TURN_SPEED_FACTOR,
          Math.cos(Math.min(Math.abs(headingDelta), Math.PI / 2)),
        );
        const targetSpeed = maxSpeed * inputMagnitude * turnAlignment;
        currentSpeed = approach(currentSpeed, targetSpeed, MOVE_ACCELERATION * dt);
      } else {
        currentSpeed = approach(currentSpeed, 0, MOVE_DECELERATION * dt);
      }

      if (currentSpeed > 0) {
        Position.x[entity] += Math.sin(heading) * currentSpeed * dt;
        Position.z[entity] += Math.cos(heading) * currentSpeed * dt;
        if (clampToCameraBounds) {
          Position.x[entity] = clamp(
            Position.x[entity],
            clampToCameraBounds.minX,
            clampToCameraBounds.maxX,
          );
          Position.z[entity] = clamp(
            Position.z[entity],
            clampToCameraBounds.minZ,
            clampToCameraBounds.maxZ,
          );
        }
      }

      JoystickState.speed[entity] = currentSpeed;
      JoystickState.active[entity] = currentSpeed > MOVING_SPEED_EPSILON ? 1 : 0;
    }
  });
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
  if (angle > Math.PI || angle < -Math.PI) {
    angle = ((((angle + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  }
  return angle;
}
