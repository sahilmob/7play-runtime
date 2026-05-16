import type { ThreeRuntime } from "./types";
import { Position, Rotation, RuntimeFlags } from "./components/core";
import { JoystickControl, JoystickState } from "./components/controller";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { queryRuntime } from "./bitecs";

const JOYSTICK_DEADZONE = 0.18;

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
    const moving = runtime.world.input.moveActive;
    for (const entity of controlledQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1) {
        continue;
      }

      JoystickState.active[entity] = moving ? 1 : 0;
      if (!moving) {
        continue;
      }

      const speed = JoystickControl.speed[entity];
      Position.x[entity] += runtime.world.input.moveX * speed * runtime.world.time.delta;
      Position.z[entity] += runtime.world.input.moveZ * speed * runtime.world.time.delta;
      Rotation.y[entity] = Math.atan2(runtime.world.input.moveX, runtime.world.input.moveZ);
    }
  });
}
