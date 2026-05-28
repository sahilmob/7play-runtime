import type { ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";
import { emitRuntimeInputEvent } from "./streams";

export function attachPointerInput(runtime: ThreeRuntime): void {
  const snapshotPointer = () => ({
    screenX: runtime.world.input.pointerScreenX,
    screenY: runtime.world.input.pointerScreenY,
    down: runtime.world.input.pointerDown,
    pressed: runtime.world.input.pointerPressed,
    released: runtime.world.input.pointerReleased,
  });

  const updateScreenPosition = (event: PointerEvent) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
  };

  const handlePointerDown = (event: PointerEvent) => {
    const previous = snapshotPointer();
    updateScreenPosition(event);
    runtime.world.input.pointerDown = true;
    runtime.world.input.pointerPressed = true;
    const current = snapshotPointer();
    emitRuntimeInputEvent(runtime.world, {
      type: "pointerdown",
      current,
      previous,
      moved: current.screenX !== previous.screenX || current.screenY !== previous.screenY,
      downChanged: current.down !== previous.down,
      pressed: true,
      released: false,
      key: "",
      code: "",
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      repeat: false,
    });
  };

  const handlePointerMove = (event: PointerEvent) => {
    const previous = snapshotPointer();
    updateScreenPosition(event);
    const current = snapshotPointer();
    emitRuntimeInputEvent(runtime.world, {
      type: "pointermove",
      current,
      previous,
      moved: current.screenX !== previous.screenX || current.screenY !== previous.screenY,
      downChanged: current.down !== previous.down,
      pressed: false,
      released: false,
      key: "",
      code: "",
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      repeat: false,
    });
  };

  const handlePointerUp = (event: PointerEvent) => {
    const previous = snapshotPointer();
    updateScreenPosition(event);
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerReleased = true;
    const current = snapshotPointer();
    emitRuntimeInputEvent(runtime.world, {
      type: "pointerup",
      current,
      previous,
      moved: current.screenX !== previous.screenX || current.screenY !== previous.screenY,
      downChanged: current.down !== previous.down,
      pressed: false,
      released: true,
      key: "",
      code: "",
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      repeat: false,
    });
  };

  runtime.renderer.domElement.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerUp);

  addRuntimeCleanup(runtime, () => {
    runtime.renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
    window.removeEventListener("pointercancel", handlePointerUp);
  });
}
