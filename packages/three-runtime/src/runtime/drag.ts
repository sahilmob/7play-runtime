import { Plane, Vector3 } from "three";
import type { ThreeRuntime } from "./types";
import { Draggable, DragFollowPointer, DragState } from "./components/interaction";
import { RuntimeFlags } from "./components/core";
import { Space } from "./components/overlay";
import { createPointerRaycastHelpers, pointerHitsRuntimeEntity } from "./spatial";
import { getRuntimeObject3D } from "./core";
import { addFrameSystem } from "./systems";
import { addRuntimeCleanup } from "./cleanup";
import { hasRuntimeComponent, observeRuntimeOnRemove, queryRuntime } from "./bitecs";
import { PathFollow } from "./components/path";
import { stopRuntimePath } from "./path-follow";
import { stageRuntimeEntityMovement } from "./transform-writes";
import { commitRuntimeStateWrite } from "./state-signals";

export function attachDrag(runtime: ThreeRuntime): void {
  const draggableQuery = queryRuntime([Draggable, DragState, RuntimeFlags]);
  const dragFollowQuery = queryRuntime([Draggable, DragFollowPointer, DragState, RuntimeFlags]);
  const { setRayFromScreen, raycaster } = createPointerRaycastHelpers(runtime);
  const pointerPosition = runtime.world.input.pointerPosition;
  const pointerWorldHit = new Vector3();
  const dragPlane = new Plane();
  const dragPlaneNormal = new Vector3();
  const dragPlanePoint = new Vector3();
  const dragOffset = new Vector3();
  const dragObjectWorldPosition = new Vector3();
  let draggedEntity: number | undefined;

  const releaseDraggedEntity = (entity: number) => {
    updatePointerPositionFromScreen(
      runtime.world.input.pointerScreenX,
      runtime.world.input.pointerScreenY,
      entity,
    );
    if (hasRuntimeComponent(runtime.world, entity, DragFollowPointer)) {
      stageRuntimeEntityMovement(
        runtime.world,
        entity,
        pointerPosition.x,
        pointerPosition.y,
        pointerPosition.z,
        "drag",
      );
    }
    draggedEntity = undefined;
    dragOffset.set(0, 0, 0);
    if (DragState.active[entity] !== 0) {
      const prev = DragState.active[entity] ?? 0;
      DragState.active[entity] = 0;
      commitRuntimeStateWrite(runtime.world, "DragState.active", "dragging", entity, prev, 0);
    }
  };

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

  const updatePointerPositionFromScreen = (
    screenX: number,
    screenY: number,
    dragEntity?: number,
  ) => {
    runtime.world.input.pointerScreenX = screenX;
    runtime.world.input.pointerScreenY = screenY;

    if (dragEntity !== undefined && hasRuntimeComponent(runtime.world, dragEntity, Space)) {
      pointerPosition.set(screenX, screenY, 0);
      return true;
    }

    setRayFromScreen(screenX, screenY);

    if (dragEntity !== undefined) {
      if (!updateDragPlane(dragEntity)) {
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
    }

    if (raycaster.ray.intersectPlane(dragPlane, pointerWorldHit)) {
      pointerPosition.copy(pointerWorldHit);
    }
    return true;
  };

  const bindDraggedEntity = (entity: number) => {
    if (
      !updatePointerPositionFromScreen(
        runtime.world.input.pointerScreenX,
        runtime.world.input.pointerScreenY,
        entity,
      )
    ) {
      return false;
    }
    draggedEntity = entity;
    const object = getRuntimeObject3D(runtime, entity);
    if (object && !hasRuntimeComponent(runtime.world, entity, Space)) {
      object.updateWorldMatrix(true, true);
      object.getWorldPosition(dragObjectWorldPosition);
      dragOffset.copy(dragObjectWorldPosition).sub(pointerWorldHit);
      pointerPosition.copy(pointerWorldHit).add(dragOffset);
    } else {
      dragOffset.set(0, 0, 0);
    }
    return true;
  };

  const getDragCandidateAtPointer = (): number | undefined => {
    for (const entity of draggableQuery(runtime.world)) {
      if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) continue;
      if (!pointerHitsRuntimeEntity(runtime, entity)) continue;
      return entity;
    }

    return undefined;
  };

  const stopDragRemoveObserver = observeRuntimeOnRemove(runtime.world, DragState, (entity) => {
    if (draggedEntity === entity) {
      draggedEntity = undefined;
      dragOffset.set(0, 0, 0);
    }
    const prev = DragState.active[entity] ?? 0;
    DragState.active[entity] = 0;
    commitRuntimeStateWrite(runtime.world, "DragState.active", "dragging", entity, prev, 0);
  });
  addRuntimeCleanup(runtime, () => {
    stopDragRemoveObserver();
    draggedEntity = undefined;
    dragOffset.set(0, 0, 0);
  });

  addFrameSystem(
    runtime,
    () => {
      if (runtime.world.input.pointerPressed) {
        const dragEntity = getDragCandidateAtPointer();
        if (dragEntity !== undefined) {
          if (
            !updatePointerPositionFromScreen(
              runtime.world.input.pointerScreenX,
              runtime.world.input.pointerScreenY,
              dragEntity,
            )
          ) {
            return;
          }
          if (hasRuntimeComponent(runtime.world, dragEntity, PathFollow)) {
            stopRuntimePath(runtime.world, dragEntity);
          }
          bindDraggedEntity(dragEntity);
          if (DragState.active[dragEntity] !== 1) {
            const prev = DragState.active[dragEntity] ?? 0;
            DragState.active[dragEntity] = 1;
            commitRuntimeStateWrite(
              runtime.world,
              "DragState.active",
              "dragging",
              dragEntity,
              prev,
              1,
            );
          }
        }
      }

      if (
        draggedEntity !== undefined &&
        RuntimeFlags.alive[draggedEntity] === 1 &&
        RuntimeFlags.active[draggedEntity] === 1 &&
        runtime.world.input.pointerDown
      ) {
        updatePointerPositionFromScreen(
          runtime.world.input.pointerScreenX,
          runtime.world.input.pointerScreenY,
          draggedEntity,
        );
      }

      if (draggedEntity === undefined && runtime.world.input.pointerDown) {
        for (const entity of draggableQuery(runtime.world)) {
          if (
            RuntimeFlags.alive[entity] !== 1 ||
            RuntimeFlags.active[entity] !== 1 ||
            DragState.active[entity] !== 1
          ) {
            continue;
          }
          if (hasRuntimeComponent(runtime.world, entity, PathFollow)) {
            stopRuntimePath(runtime.world, entity);
          }
          if (bindDraggedEntity(entity)) {
            updatePointerPositionFromScreen(
              runtime.world.input.pointerScreenX,
              runtime.world.input.pointerScreenY,
              entity,
            );
            break;
          }
        }
      }

      if (
        draggedEntity !== undefined &&
        (RuntimeFlags.alive[draggedEntity] !== 1 ||
          RuntimeFlags.active[draggedEntity] !== 1 ||
          DragState.active[draggedEntity] !== 1)
      ) {
        draggedEntity = undefined;
        dragOffset.set(0, 0, 0);
      }

      if (runtime.world.input.pointerReleased && draggedEntity !== undefined) {
        releaseDraggedEntity(draggedEntity);
      } else if (
        draggedEntity !== undefined &&
        !runtime.world.input.pointerDown &&
        !runtime.world.input.pointerPressed
      ) {
        releaseDraggedEntity(draggedEntity);
      }

      for (const entity of dragFollowQuery(runtime.world)) {
        if (
          RuntimeFlags.alive[entity] !== 1 ||
          RuntimeFlags.active[entity] !== 1 ||
          DragState.active[entity] !== 1
        )
          continue;
        stageRuntimeEntityMovement(
          runtime.world,
          entity,
          pointerPosition.x,
          pointerPosition.y,
          pointerPosition.z,
          "drag",
        );
      }
    },
    200,
  );
}
