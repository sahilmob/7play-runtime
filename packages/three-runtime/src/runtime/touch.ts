import { defineComponent, defineQuery } from "bitecs";
import { Raycaster, Vector2, type Intersection } from "three";
import type { ThreeRuntime } from "./types";

export function attachTouch(runtime: ThreeRuntime): void {
  const Touchable = defineComponent();
  const touchableQuery = defineQuery([Touchable, runtime.RuntimeFlags]);
  const touchHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
  const raycaster = new Raycaster();
  raycaster.firstHitOnly = true;
  const pointer = new Vector2();

  const screenToNdc = (event: PointerEvent) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    return new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };

  const eventHitsEntity = (event: PointerEvent, entity: number) => {
    const object = runtime.object3D(entity);
    if (!object || runtime.RuntimeFlags.visible[entity] !== 1) return false;
    pointer.copy(screenToNdc(event));
    raycaster.setFromCamera(pointer, runtime.camera);
    const hits: Intersection[] = raycaster.intersectObject(object, true);
    return hits.length > 0;
  };

  runtime.Touchable = Touchable;
  runtime.touchHandlers = touchHandlers;

  runtime.renderer.domElement.addEventListener("pointerdown", (event: PointerEvent) => {
    for (const entity of touchableQuery(runtime.world)) {
      if (runtime.RuntimeFlags.alive[entity] !== 1) continue;
      if (!eventHitsEntity(event, entity)) continue;
      touchHandlers[entity]?.(event);
    }
  });
}
