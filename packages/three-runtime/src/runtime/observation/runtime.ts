import { addFrameSystem } from "../systems";
import type { ThreeRuntime } from "../types";
import { tickRuntimeObservations } from "./instance";

export function attachObservation(runtime: ThreeRuntime): void {
  addFrameSystem(
    runtime,
    () => {
      tickRuntimeObservations(runtime.world);
    },
    150,
  );
}
