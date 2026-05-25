import { Plane, Vector3 } from "three";
import type { ThreeRuntime } from "./types";
import { Draggable, DragFollowPointer, DragState } from "./components/interaction";
import { RuntimeFlags } from "./components/core";
import { Space } from "./components/overlay";
import { createPointerRaycastHelpers } from "./spatial";
import { getRuntimeObject3D } from "./core";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { hasRuntimeComponent, observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { PathFollow } from "./components/path";
import { stopRuntimePath } from "./path-follow";
import {
  claimMovementAuthority,
  MOVEMENT_AUTHORITY_DRAG,
  MOVEMENT_AUTHORITY_CONTROLLER,
  MOVEMENT_AUTHORITY_MANUAL,
  releaseMovementAuthority,
} from "./transform-authority";

export function attachDrag(runtime: ThreeRuntime): void {
  const draggableQuery = queryRuntime([Draggable, DragState, RuntimeFlags]);
  const dragFollowQuery = queryRuntime([Draggable, DragFollowPointer, DragState, RuntimeFlags]);
  const { eventHitsEntity, setRayFromEvent, raycaster } = createPointerRaycastHelpers(runtime);
  const pointerPosition = runtime.world.input.pointerPosition;
  const pointerWorldHit = new Vector3();
  const dragPlane = new Plane();
  const dragPlaneNormal = new Vector3();
  const dragPlanePoint = new Vector3();
  const dragOffset = new Vector3();
  const dragObjectWorldPosition = new Vector3();
  const queuedDragStartEvents: Array<PointerEvent | undefined> = [];
  const queuedDragMoveEvents: Array<PointerEvent | undefined> = [];
  const queuedDragEndEvents: Array<PointerEvent | undefined> = [];
  let pendingPointerDownEvent: PointerEvent | undefined;
  let pendingPointerMoveEvent: PointerEvent | undefined;
  let pendingPointerReleaseEvent: PointerEvent | undefined;
  let draggedEntity: number | undefined;

  const updateDragPlane = (entity: number) => {
    const object = getRuntimeObject3D(runtime, entity);
    if (!object) return false;
    object.updateWorldMatrix(true, true);
    object.getWorldPosition(dragPlanePoint);

    if (runtime.space !== "world3d") {
      dragPlaneNormal.set(0, 0, 1);
    } else {
      runtime.camera.getWorldDirection(dragPlaneNormal);
    }

    dragPlane.setFromNormalAndCoplanarPoint(dragPlaneNormal, dragPlanePoint);
    return true;
  };

  const updatePointerPosition = (event: PointerEvent, dragEntity?: number) => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;

    if (dragEntity !== undefined && hasRuntimeComponent(runtime.world, dragEntity, Space)) {
      return true;
    }
    setRayFromEvent(event);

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
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      if (!eventHitsEntity(event, entity)) continue;
      return entity;
    }

    return undefined;
  };

  const stopDragRemoveObserver = observeRuntimeOnRemove(runtime.world, DragState, (entity) => {
    if (draggedEntity === entity) {
      draggedEntity = undefined;
      dragOffset.set(0, 0, 0);
    }
    DragState.active[entity] = 0;
    for (const rule of runtime.world.interaction.dragBooleanFlagRules[entity] ?? []) {
      rule.flagStore[rule.flagIndex] = 0;
    }
  });
  const handlePointerDown = (event: PointerEvent) => {
    pendingPointerDownEvent = event;
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
    runtime.world.input.pointerDown = true;
    runtime.world.input.pointerPressed = true;
  };
  runtime.renderer.domElement.addEventListener("pointerdown", handlePointerDown);

  const handlePointerMove = (event: PointerEvent) => {
    pendingPointerMoveEvent = event;
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
  };
  window.addEventListener("pointermove", handlePointerMove);

  const finishDrag = (event: PointerEvent) => {
    pendingPointerReleaseEvent = event;
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    runtime.world.input.pointerScreenX = event.clientX - rect.left;
    runtime.world.input.pointerScreenY = event.clientY - rect.top;
    runtime.world.input.pointerDown = false;
    runtime.world.input.pointerReleased = true;
  };

  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  addRuntimeCleanup(runtime, () => {
    stopDragRemoveObserver();
    runtime.renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", finishDrag);
    window.removeEventListener("pointercancel", finishDrag);
    pendingPointerDownEvent = undefined;
    pendingPointerMoveEvent = undefined;
    pendingPointerReleaseEvent = undefined;
    draggedEntity = undefined;
    dragOffset.set(0, 0, 0);
    queuedDragStartEvents.length = 0;
    queuedDragMoveEvents.length = 0;
    queuedDragEndEvents.length = 0;
  });

  addFrameSystem(
    runtime,
    () => {
      if (runtime.world.input.pointerPressed && pendingPointerDownEvent) {
        const dragEntity = getDragCandidate(pendingPointerDownEvent);
        if (
          dragEntity !== undefined &&
          updatePointerPosition(pendingPointerDownEvent, dragEntity)
        ) {
          if (hasRuntimeComponent(runtime.world, dragEntity, PathFollow)) {
            stopRuntimePath(runtime.world, dragEntity);
          }
          releaseMovementAuthority(runtime.world, dragEntity, MOVEMENT_AUTHORITY_MANUAL);
          releaseMovementAuthority(runtime.world, dragEntity, MOVEMENT_AUTHORITY_CONTROLLER);
          draggedEntity = dragEntity;
          const object = getRuntimeObject3D(runtime, dragEntity);
          if (object) {
            object.updateWorldMatrix(true, true);
            object.getWorldPosition(dragObjectWorldPosition);
            dragOffset.copy(dragObjectWorldPosition).sub(pointerWorldHit);
            pointerPosition.copy(pointerWorldHit).add(dragOffset);
          } else {
            dragOffset.set(0, 0, 0);
          }
          DragState.active[dragEntity] = 1;
          for (const rule of runtime.world.interaction.dragBooleanFlagRules[dragEntity] ?? []) {
            rule.flagStore[rule.flagIndex] = 1;
          }
          DragState.queuedStart[dragEntity] = 1;
          queuedDragStartEvents[dragEntity] = pendingPointerDownEvent;
        }
        pendingPointerDownEvent = undefined;
      }

      if (
        draggedEntity !== undefined &&
        RuntimeFlags.alive[draggedEntity] === 1 &&
        RuntimeFlags.active[draggedEntity] === 1 &&
        pendingPointerMoveEvent
      ) {
        if (updatePointerPosition(pendingPointerMoveEvent, draggedEntity)) {
          DragState.queuedMove[draggedEntity] = 1;
          queuedDragMoveEvents[draggedEntity] = pendingPointerMoveEvent;
        }
        pendingPointerMoveEvent = undefined;
      }
      if (draggedEntity === undefined) {
        pendingPointerMoveEvent = undefined;
      }

      if (runtime.world.input.pointerReleased && pendingPointerReleaseEvent) {
        if (draggedEntity !== undefined) {
          const entity = draggedEntity;
          updatePointerPosition(pendingPointerReleaseEvent, entity);
          draggedEntity = undefined;
          dragOffset.set(0, 0, 0);
          DragState.active[entity] = 0;
          releaseMovementAuthority(runtime.world, entity, MOVEMENT_AUTHORITY_DRAG);
          for (const rule of runtime.world.interaction.dragBooleanFlagRules[entity] ?? []) {
            rule.flagStore[rule.flagIndex] = 0;
          }
          DragState.queuedEnd[entity] = 1;
          queuedDragEndEvents[entity] = pendingPointerReleaseEvent;
        }
        pendingPointerReleaseEvent = undefined;
      }

      for (const entity of dragFollowQuery(runtime.world)) {
        if (
          RuntimeFlags.alive[entity] !== 1 ||
          RuntimeFlags.active[entity] !== 1 ||
          DragState.active[entity] !== 1
        )
          continue;
        claimMovementAuthority(
          runtime.world,
          entity,
          MOVEMENT_AUTHORITY_DRAG,
          pointerPosition.x,
          pointerPosition.y,
          pointerPosition.z,
        );
      }
      for (const entity of draggableQuery(runtime.world)) {
        if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
        if (DragState.queuedStart[entity] === 1) {
          DragState.queuedStart[entity] = 0;
          const event = queuedDragStartEvents[entity];
          queuedDragStartEvents[entity] = undefined;
          if (event) {
            runtime.world.interaction.dragStartHandlers[entity]?.(event);
          }
        }
        if (DragState.queuedMove[entity] === 1) {
          DragState.queuedMove[entity] = 0;
          const event = queuedDragMoveEvents[entity];
          queuedDragMoveEvents[entity] = undefined;
          if (event) {
            runtime.world.interaction.dragMoveHandlers[entity]?.(event);
          }
        }
        if (DragState.queuedEnd[entity] === 1) {
          DragState.queuedEnd[entity] = 0;
          const event = queuedDragEndEvents[entity];
          queuedDragEndEvents[entity] = undefined;
          if (event) {
            runtime.world.interaction.dragEndHandlers[entity]?.(event);
          }
        }
      }
    },
    200,
  );
}
