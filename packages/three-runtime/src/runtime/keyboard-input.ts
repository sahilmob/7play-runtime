import type { ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";

export function attachKeyboardInput(runtime: ThreeRuntime): void {
  const handleKeyboardEvent = (event: KeyboardEvent) => {
    runtime.world.input.keyboardVersion += 1;
    runtime.world.input.keyboardEvent = {
      type: event.type,
      key: event.key,
      code: event.code,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      repeat: event.repeat,
    };
  };

  window.addEventListener("keydown", handleKeyboardEvent);
  window.addEventListener("keyup", handleKeyboardEvent);

  addRuntimeCleanup(runtime, () => {
    window.removeEventListener("keydown", handleKeyboardEvent);
    window.removeEventListener("keyup", handleKeyboardEvent);
  });
}
