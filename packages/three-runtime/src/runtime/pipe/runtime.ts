import { addFrameSystem } from "../systems";
import type { ThreeRuntime } from "../types";
import { tickRuntimePipes } from "./instance";

export function attachPipe(runtime: ThreeRuntime): void {
  addFrameSystem(
    runtime,
    () => {
      tickRuntimePipes(runtime.world);
    },
    160,
  );
}
