import type { ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";
import { emitRuntimeInputEvent } from "./streams";

export function attachPointerInput(runtime: ThreeRuntime): void {
  let activePointerId: number | undefined;
  const documentTarget =
    "ownerDocument" in runtime.renderer.domElement
      ? (runtime.renderer.domElement.ownerDocument ?? null)
      : null;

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
    activePointerId = event.pointerId;
    runtime.world.input.pointerDown = true;
    runtime.world.input.pointerPressed = true;
    runtime.world.input.pointerReleased = false;
    runtime.renderer.domElement.setPointerCapture?.(event.pointerId);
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
    if (activePointerId !== undefined && event.pointerId !== activePointerId) {
      return;
    }
    if (runtime.world.input.pointerDown && event.buttons === 0) {
      handlePointerUp(event);
      return;
    }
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
    if (activePointerId !== undefined && event.pointerId !== activePointerId) {
      return;
    }
    const previous = snapshotPointer();
    updateScreenPosition(event);
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerPressed = false;
    runtime.world.input.pointerReleased = true;
    activePointerId = undefined;
    runtime.renderer.domElement.releasePointerCapture?.(event.pointerId);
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

  const handleLostPointerCapture = (event: PointerEvent) => {
    if (!runtime.world.input.pointerDown) {
      return;
    }
    handlePointerUp(event);
  };

  const handleWindowBlur = () => {
    if (!runtime.world.input.pointerDown) {
      return;
    }
    const previous = snapshotPointer();
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerPressed = false;
    runtime.world.input.pointerReleased = true;
    activePointerId = undefined;
    const current = snapshotPointer();
    emitRuntimeInputEvent(runtime.world, {
      type: "pointerup",
      current,
      previous,
      moved: false,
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
  runtime.renderer.domElement.addEventListener("pointermove", handlePointerMove);
  runtime.renderer.domElement.addEventListener("pointerup", handlePointerUp);
  runtime.renderer.domElement.addEventListener("pointercancel", handlePointerUp);
  runtime.renderer.domElement.addEventListener("lostpointercapture", handleLostPointerCapture);
  documentTarget?.addEventListener("pointermove", handlePointerMove);
  documentTarget?.addEventListener("pointerup", handlePointerUp);
  documentTarget?.addEventListener("pointercancel", handlePointerUp);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerUp);
  window.addEventListener("blur", handleWindowBlur);

  addRuntimeCleanup(runtime, () => {
    runtime.renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
    runtime.renderer.domElement.removeEventListener("pointermove", handlePointerMove);
    runtime.renderer.domElement.removeEventListener("pointerup", handlePointerUp);
    runtime.renderer.domElement.removeEventListener("pointercancel", handlePointerUp);
    runtime.renderer.domElement.removeEventListener("lostpointercapture", handleLostPointerCapture);
    documentTarget?.removeEventListener("pointermove", handlePointerMove);
    documentTarget?.removeEventListener("pointerup", handlePointerUp);
    documentTarget?.removeEventListener("pointercancel", handlePointerUp);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
    window.removeEventListener("pointercancel", handlePointerUp);
    window.removeEventListener("blur", handleWindowBlur);
  });
}
