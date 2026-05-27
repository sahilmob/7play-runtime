import type { ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";

export function attachPointerInput(runtime: ThreeRuntime): void {
  const updateScreenPosition = (event: PointerEvent) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
  };

  const handlePointerDown = (event: PointerEvent) => {
    updateScreenPosition(event);
    runtime.world.input.pointerDown = true;
    runtime.world.input.pointerPressed = true;
  };

  const handlePointerMove = (event: PointerEvent) => {
    updateScreenPosition(event);
  };

  const handlePointerUp = (event: PointerEvent) => {
    updateScreenPosition(event);
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerReleased = true;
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
