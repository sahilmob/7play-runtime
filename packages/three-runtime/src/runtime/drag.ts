import { defineComponent, defineQuery } from "bitecs";
import { Plane, Raycaster, Vector2, Vector3, type Intersection } from "three";
import type { ThreeRuntime } from "./types";

export function attachDrag(runtime: ThreeRuntime): void {
  const Draggable = defineComponent();
  const draggableQuery = defineQuery([Draggable, runtime.RuntimeFlags]);
  const dragStartHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
  const dragMoveHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
  const dragEndHandlers: Array<((event: PointerEvent) => void) | undefined> = [];
  const raycaster = new Raycaster();
  raycaster.firstHitOnly = true;
  const pointer = new Vector2();
  const pointerPosition = new Vector3();
  const pointerWorldHit = new Vector3();
  const dragPlane = new Plane();
  const dragPlaneNormal = new Vector3();
  const dragPlanePoint = new Vector3();
  const dragOffset = new Vector3();
  const dragObjectWorldPosition = new Vector3();
  let draggedEntity: number | undefined;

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

  const updateDragPlane = (entity: number) => {
    const object = runtime.object3D(entity);
    if (!object) return false;
    object.updateWorldMatrix(true, true);
    object.getWorldPosition(dragPlanePoint);

    if (runtime.view === "isometric") {
      dragPlaneNormal.set(0, 1, 0);
    } else {
      runtime.camera.getWorldDirection(dragPlaneNormal);
    }

    dragPlane.setFromNormalAndCoplanarPoint(dragPlaneNormal, dragPlanePoint);
    return true;
  };

  const updatePointerPosition = (event: PointerEvent, dragEntity?: number) => {
    pointer.copy(screenToNdc(event));
    raycaster.setFromCamera(pointer, runtime.camera);

    if (dragEntity !== undefined && !updateDragPlane(dragEntity)) {
      return false;
    }

    if (!raycaster.ray.intersectPlane(dragPlane, pointerWorldHit)) {
      return false;
    }

    pointerPosition.copy(pointerWorldHit);
    if (draggedEntity !== undefined) {
      pointerPosition.add(dragOffset);
    }

    return true;
  };

  const getDragCandidate = (event: PointerEvent): number | undefined => {
    for (const entity of draggableQuery(runtime.world)) {
      if (runtime.RuntimeFlags.alive[entity] !== 1) continue;
      if (!eventHitsEntity(event, entity)) continue;
      return entity;
    }

    return undefined;
  };

  const previousDestroyEntity = runtime.destroyEntity.bind(runtime);
  runtime.destroyEntity = (entity: number) => {
    if (draggedEntity === entity) {
      draggedEntity = undefined;
      dragOffset.set(0, 0, 0);
    }
    previousDestroyEntity(entity);
  };

  runtime.Draggable = Draggable;
  runtime.pointerPosition = pointerPosition;
  runtime.dragStartHandlers = dragStartHandlers;
  runtime.dragMoveHandlers = dragMoveHandlers;
  runtime.dragEndHandlers = dragEndHandlers;

  runtime.renderer.domElement.addEventListener("pointerdown", (event: PointerEvent) => {
    const dragEntity = getDragCandidate(event);
    if (dragEntity === undefined) {
      return;
    }

    if (!updatePointerPosition(event, dragEntity)) {
      return;
    }

    draggedEntity = dragEntity;
    const object = runtime.object3D(dragEntity);
    if (object) {
      object.updateWorldMatrix(true, true);
      object.getWorldPosition(dragObjectWorldPosition);
      dragOffset.copy(dragObjectWorldPosition).sub(pointerWorldHit);
      pointerPosition.copy(pointerWorldHit).add(dragOffset);
    } else {
      dragOffset.set(0, 0, 0);
    }
    dragStartHandlers[dragEntity]?.(event);
  });

  window.addEventListener("pointermove", (event: PointerEvent) => {
    if (draggedEntity === undefined || runtime.RuntimeFlags.alive[draggedEntity] !== 1) {
      return;
    }

    if (!updatePointerPosition(event)) {
      return;
    }

    dragMoveHandlers[draggedEntity]?.(event);
  });

  const finishDrag = (event: PointerEvent) => {
    if (draggedEntity === undefined) {
      return;
    }

    const entity = draggedEntity;
    updatePointerPosition(event);
    draggedEntity = undefined;
    dragOffset.set(0, 0, 0);
    dragEndHandlers[entity]?.(event);
  };

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
}
