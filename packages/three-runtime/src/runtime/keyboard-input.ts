import type { ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";
import { emitRuntimeInputEvent } from "./streams";

export function attachKeyboardInput(runtime: ThreeRuntime): void {
  const handleKeyboardEvent = (event: KeyboardEvent) => {
    emitRuntimeInputEvent(runtime.world, {
      type: event.type as "keydown" | "keyup",
      current: null,
      previous: null,
      moved: false,
      downChanged: false,
      pressed: false,
      released: false,
      key: event.key,
      code: event.code,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      repeat: event.repeat,
    });
  };

  window.addEventListener("keydown", handleKeyboardEvent);
  window.addEventListener("keyup", handleKeyboardEvent);

  addRuntimeCleanup(runtime, () => {
    window.removeEventListener("keydown", handleKeyboardEvent);
    window.removeEventListener("keyup", handleKeyboardEvent);
  });
}
