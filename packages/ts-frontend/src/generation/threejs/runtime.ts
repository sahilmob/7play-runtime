import type { LoweredExpression, LoweredProgramModel } from "@/lowered-model";

export function generateRuntimeImports(
  program: LoweredProgramModel,
  options?: {
    overlay?: boolean;
    stringState?: boolean;
  },
): string[] {
  const features = program.features;
  const imports = [
    `import { activateRuntimeEntity as __activateRuntimeEntityHelper, createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, deactivateRuntimeEntity as __deactivateRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper, queueRuntimeEntityDestroy as __queueRuntimeEntityDestroyHelper } from "@7play/three-runtime/runtime/core";`,
    `import { addFrameSystem as __addFrameSystemHelper, runRuntimeEntityUpdate as __runRuntimeEntityUpdateHelper, setRuntimeEntityUpdate as __setRuntimeEntityUpdateHelper } from "@7play/three-runtime/runtime/systems";`,
    `import { commitRuntimeStateWrite as __commitRuntimeStateWriteHelper } from "@7play/three-runtime/runtime/state-signals";`,
    `import { Position, Rotation, ${features.raycast ? "Raycastable, " : ""}RuntimeFlags, Scale, Transform, Updatable } from "@7play/three-runtime/runtime/components/core";`,
    `import { CameraBounds, CameraFollow } from "@7play/three-runtime/runtime/components/camera";`,
    `import { attachRenderSync } from "@7play/three-runtime/runtime/render-sync";`,
  ];

  if (features.drag) {
    imports.push(
      `import { ${[features.drag ? "Draggable, DragFollowPointer, DragState" : ""]
        .filter(Boolean)
        .join(", ")} } from "@7play/three-runtime/runtime/components/interaction";`,
    );
  }

  if (features.joystick) {
    imports.push(
      `import { JoystickControl, JoystickMotion, JoystickState } from "@7play/three-runtime/runtime/components/controller";`,
    );
    imports.push(`import { attachController } from "@7play/three-runtime/runtime/controller";`);
    imports.push(
      `import { clearRuntimeMoveIntent as __clearRuntimeMoveIntentHelper, setRuntimeMoveIntent as __setRuntimeMoveIntentHelper } from "@7play/three-runtime/runtime/move-intent";`,
    );
  }

  const renderComponentImports = [
    features.model ? "ModelRef" : "",
    features.sprite || options?.overlay ? "Sprite" : "",
    features.tint ? "Tint" : "",
  ].filter(Boolean);

  if (renderComponentImports.length > 0) {
    imports.push(
      `import { ${renderComponentImports.join(", ")} } from "@7play/three-runtime/runtime/components/render";`,
    );
  }

  if (features.animation) {
    imports.push(
      `import { AnimationSelection } from "@7play/three-runtime/runtime/components/animation";`,
    );
  }

  if (features.model || features.animation || features.tint) {
    imports.push(`import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`);
  }

  if (features.sprite) {
    imports.push(
      `import { attachSpriteRender } from "@7play/three-runtime/runtime/sprite-render";`,
    );
  }

  if (
    features.model ||
    features.sprite ||
    features.tint ||
    options?.stringState ||
    options?.overlay
  ) {
    imports.push(
      `import { internRuntimeString as __internRuntimeString, resolveRuntimeString as __resolveRuntimeString } from "@7play/three-runtime/runtime/string-table";`,
    );
  }

  if (features.motion) {
    imports.push(
      `import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "@7play/three-runtime/runtime/components/motion";`,
    );
    imports.push(`import { attachMotion } from "@7play/three-runtime/runtime/motion";`);
  }

  if (features.transformWrites) {
    imports.push(
      `import { attachTransformConflictDebug, attachTransformWrites, moveRuntimeEntityBy as __moveRuntimeEntityByHelper, moveRuntimeEntityTo as __moveRuntimeEntityToHelper, rotateRuntimeEntityBy as __rotateRuntimeEntityByHelper, rotateRuntimeEntityTo as __rotateRuntimeEntityToHelper } from "@7play/three-runtime/runtime/transform-writes";`,
    );
  }

  if (features.pathFollow) {
    imports.push(`import { PathFollow } from "@7play/three-runtime/runtime/components/path";`);
    imports.push(
      `import { attachPathFollow, getRuntimePathHeading as __getRuntimePathHeadingHelper, getRuntimePathPosition as __getRuntimePathPositionHelper, getRuntimePathSegment as __getRuntimePathSegmentHelper, isRuntimePathActive as __isRuntimePathActiveHelper, isRuntimePathComplete as __isRuntimePathCompleteHelper, registerRuntimePath as __registerRuntimePathHelper, startRuntimePath as __startRuntimePathHelper, stopRuntimePath as __stopRuntimePathHelper } from "@7play/three-runtime/runtime/path-follow";`,
    );
  }

  if (features.pipe) {
    imports.push(
      `import { addRuntimePipeCleanup as __addRuntimePipeCleanupHelper, attachPipe, createRuntimePipe as __createRuntimePipeHelper, disposeRuntimePipe as __disposeRuntimePipeHelper, scheduleRuntimePipeAnimation as __scheduleRuntimePipeAnimationHelper, scheduleRuntimePipeDelay as __scheduleRuntimePipeDelayHelper } from "@7play/three-runtime/runtime/pipe";`,
    );
    imports.push(
      `import { claimRuntimeEntity as __claimRuntimeEntityHelper } from "@7play/three-runtime/runtime/claim";`,
    );
  }

  if (features.observation || features.overlap) {
    imports.push(
      `import { addRuntimeObservationCleanup as __addRuntimeObservationCleanupHelper, attachObservation, createRuntimeObservation as __createRuntimeObservationHelper, setRuntimeObservationTick as __setRuntimeObservationTickHelper } from "@7play/three-runtime/runtime/observation";`,
    );
    imports.push(
      `import { subscribeRuntimeStateSignal as __subscribeRuntimeStateSignalHelper } from "@7play/three-runtime/runtime/state-signals";`,
    );
  }

  if (features.fsm) {
    imports.push(
      `import { attachRuntimeEntityStateMachine as __attachRuntimeEntityStateMachineHelper, matchesRuntimeEntityState as __matchesRuntimeEntityStateHelper, registerRuntimeEntityStateLifecycle as __registerRuntimeEntityStateLifecycleHelper, registerRuntimeStateMachine as __registerRuntimeStateMachineHelper, resolveRuntimeEntityState as __resolveRuntimeEntityStateHelper, sendRuntimeEntityStateEvent as __sendRuntimeEntityStateEventHelper, subscribeRuntimeStateChanges as __subscribeRuntimeStateChangesHelper } from "@7play/three-runtime/runtime/fsm/entity";`,
    );
  }

  imports.push(
    `import { beginRepeatedRenderFrame as __beginRepeatedRenderFrameHelper, endRepeatedRenderFrame as __endRepeatedRenderFrameHelper, reconcileRepeatedEntity as __reconcileRepeatedEntityHelper } from "@7play/three-runtime/runtime/repeated-render";`,
  );

  if (features.raycast || features.pointer) {
    imports.push(
      `import { ${[
        features.raycast ? "raycastRuntimeEntities as __raycastRuntimeEntitiesHelper" : "",
        features.pointer ? "pointerHitsRuntimeEntity as __pointerHitsRuntimeEntityHelper" : "",
      ]
        .filter(Boolean)
        .join(", ")} } from "@7play/three-runtime/runtime/spatial";`,
    );
  }

  if (features.sound) {
    imports.push(`import { attachSound } from "@7play/three-runtime/runtime/sound";`);
  }

  if (features.pointer || features.drag) {
    imports.push(
      `import { attachPointerInput } from "@7play/three-runtime/runtime/pointer-input";`,
    );
  }

  if (features.pointer) {
    imports.push(
      `import { attachKeyboardInput } from "@7play/three-runtime/runtime/keyboard-input";`,
    );
  }

  if (features.drag) {
    imports.push(`import { attachDrag } from "@7play/three-runtime/runtime/drag";`);
  }

  if (features.overlap) {
    imports.push(`import { attachOverlap } from "@7play/three-runtime/runtime/overlap";`);
  }

  if (options?.overlay) {
    imports.push(
      `import { Anchor, Follow, Overlay, Size, Space, Text } from "@7play/three-runtime/runtime/components/overlay";`,
    );
    imports.push(`import { attachOverlay } from "@7play/three-runtime/runtime/overlay-space";`);
    imports.push(
      `import { createDefaultJoystickBaseSprite, createDefaultJoystickThumbSprite, createDefaultTutorialSpriteSheet, DEFAULT_JOYSTICK_SIZE, DEFAULT_TUTORIAL_FPS, DEFAULT_TUTORIAL_FRAME_HEIGHT, DEFAULT_TUTORIAL_FRAME_WIDTH } from "@7play/three-runtime/runtime/default-hud";`,
    );
  }

  return imports;
}

export function generateRuntimeBinding(
  program: LoweredProgramModel,
  options?: {
    overlay?: boolean;
  },
): string {
  const features = program.features;
  const runtimeOptions = [
    `background: ${emitRuntimeConfigExpression(program.config?.background, `"black"`)}`,
    `space: ${emitRuntimeConfigExpression(program.config?.space, `"world3d"`)}`,
    generateDebugRuntimeOption(program.config),
    generateHudRuntimeOption(program.config),
  ]
    .filter(Boolean)
    .join(", ");
  const lines = [`const __runtime = createCoreRuntime({ ${runtimeOptions} });`];
  lines.push(`attachRenderSync(__runtime);`);

  if (features.model || features.animation || features.tint) {
    lines.push(`attachModelAssets(__runtime);`);
  }
  if (features.sprite) {
    lines.push(`attachSpriteRender(__runtime);`);
  }
  if (features.motion) {
    lines.push(`attachMotion(__runtime);`);
  }
  if (features.transformWrites) {
    lines.push(`attachTransformWrites(__runtime);`);
    lines.push(`if (import.meta.env?.DEV) { attachTransformConflictDebug(__runtime); }`);
  }
  if (features.pathFollow) {
    lines.push(`attachPathFollow(__runtime);`);
  }
  if (features.pipe) {
    lines.push(`attachPipe(__runtime);`);
  }
  if (features.observation || features.overlap) {
    lines.push(`attachObservation(__runtime);`);
  }
  if (features.sound) {
    lines.push(`attachSound(__runtime);`);
  }
  if (features.pointer || features.drag) {
    lines.push(`attachPointerInput(__runtime);`);
  }
  if (features.pointer) {
    lines.push(`attachKeyboardInput(__runtime);`);
  }
  if (features.drag) {
    lines.push(`attachDrag(__runtime);`);
  }
  if (features.joystick) {
    lines.push(`attachController(__runtime);`);
  }
  if (features.overlap) {
    lines.push(`attachOverlap(__runtime);`);
  }
  if (options?.overlay) {
    lines.push(`attachOverlay(__runtime);`);
  }

  lines.push(`const {`);
  lines.push(`  world,`);
  lines.push(`  renderer,`);
  lines.push(`  start: __start,`);
  lines.push(`} = __runtime;`);
  if (features.sound || features.model || features.animation) {
    lines.push(`const {`);
    if (features.sound) {
      lines.push(`  audioListener,`);
      lines.push(`  createSoundController: __createSoundController,`);
      lines.push(`  loadSoundAssets: __loadSoundAssets,`);
    }
    if (features.model || features.animation) {
      lines.push(`  loadModelAssets: __loadModelAssets,`);
    }
    lines.push(`} = world.assets;`);
  }
  lines.push(
    `const __createRuntimeEntity = (object, parentEntity) => __createRuntimeEntityHelper(__runtime, object, parentEntity);`,
  );
  lines.push(
    `const __setDebugEntityName = (entity, name) => { world.metadata.entityNames[entity] = name; };`,
  );
  lines.push(
    `const __queueDestroyEntity = (entity) => { if (entity != null) __queueRuntimeEntityDestroyHelper(__runtime, entity); };`,
  );
  lines.push(
    `const __commitStateWrite = (storeId, field, entity, prev, next) => __commitRuntimeStateWriteHelper(world, storeId, field, entity, prev, next);`,
  );
  if (features.joystick) {
    lines.push(
      `const __setMoveIntent = (x, y, deadzone = 0) => __setRuntimeMoveIntentHelper(world, x, y, deadzone);`,
    );
    lines.push(`const __clearMoveIntent = () => __clearRuntimeMoveIntentHelper(world);`);
  }
  lines.push(
    `const __activateEntity = (entity) => { if (entity != null) __activateRuntimeEntityHelper(__runtime, entity); };`,
  );
  lines.push(
    `const __deactivateEntity = (entity) => { if (entity != null) __deactivateRuntimeEntityHelper(__runtime, entity); };`,
  );
  if (features.transformWrites) {
    lines.push(
      `const __moveEntityTo = (entity, x, y, z) => __moveRuntimeEntityToHelper(world, entity, x, y, z);`,
    );
    lines.push(
      `const __moveEntityBy = (entity, x, y, z) => __moveRuntimeEntityByHelper(world, entity, x, y, z);`,
    );
    lines.push(
      `const __rotateEntityTo = (entity, x, y, z) => __rotateRuntimeEntityToHelper(world, entity, x, y, z);`,
    );
    lines.push(
      `const __rotateEntityBy = (entity, x, y, z) => __rotateRuntimeEntityByHelper(world, entity, x, y, z);`,
    );
  }
  if (features.pipe) {
    lines.push(`const __createPipe = (scope) => __createRuntimePipeHelper(world, scope);`);
    lines.push(
      `const __pipeAddCleanup = (pipeId, cleanup) => __addRuntimePipeCleanupHelper(world, pipeId, cleanup);`,
    );
    lines.push(`const __disposePipe = (pipeId) => __disposeRuntimePipeHelper(world, pipeId);`);
    lines.push(
      `const __pipeDelay = (pipeId, delayMs, callback) => __scheduleRuntimePipeDelayHelper(world, pipeId, delayMs, callback);`,
    );
    lines.push(
      `const __pipeClaimEntity = (pipeId, entity, channel) => entity != null && __claimRuntimeEntityHelper(world, pipeId, entity, channel);`,
    );
    lines.push(
      `const __pipeAnimate = (pipeId, durationMs, onProgress, onComplete) => __scheduleRuntimePipeAnimationHelper(world, pipeId, durationMs, onProgress, onComplete);`,
    );
  }
  if (features.observation || features.overlap) {
    lines.push(
      `const __observe = (scope, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); __setRuntimeObservationTickHelper(world, observationId, callback); return observationId; };`,
    );
    lines.push(
      `const __observeQuery = (scope, evaluate, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousKeys = []; __setRuntimeObservationTickHelper(world, observationId, () => { const nextValues = evaluate(); const nextKeys = nextValues.map((value) => value?.entity ?? value); const changed = !initialized || nextKeys.length !== previousKeys.length || nextKeys.some((key, index) => key !== previousKeys[index]); if (!changed) { return; } initialized = true; previousKeys = nextKeys; callback(nextValues); }); return observationId; };`,
    );
    lines.push(
      `const __observeQueryChanges = (scope, evaluate, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousValues = []; let previousKeys = []; __setRuntimeObservationTickHelper(world, observationId, () => { const nextValues = evaluate(); const nextKeys = nextValues.map((value) => value?.entity ?? value); const changed = !initialized || nextKeys.length !== previousKeys.length || nextKeys.some((key, index) => key !== previousKeys[index]); if (!changed) { return; } const change = __queryChanges(nextValues, previousValues); initialized = true; previousValues = nextValues; previousKeys = nextKeys; callback(change); }); return observationId; };`,
    );
    lines.push(
      `const __observeState = (scope, storeId, field, entity, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const unsubscribe = __subscribeRuntimeStateSignalHelper(world, storeId, field, entity, callback); __addRuntimeObservationCleanupHelper(world, observationId, unsubscribe); return observationId; };`,
    );
    lines.push(
      `const __observeStateChanges = (scope, entity, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const unsubscribe = __subscribeRuntimeStateChangesHelper(world, entity, callback); __addRuntimeObservationCleanupHelper(world, observationId, unsubscribe); return observationId; };`,
    );
    lines.push(
      `const __observeTimer = (scope, delayMs, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const timeoutId = globalThis.setTimeout(() => { callback(delayMs); }, Math.max(0, delayMs)); __addRuntimeObservationCleanupHelper(world, observationId, () => globalThis.clearTimeout(timeoutId)); return observationId; };`,
    );
    lines.push(
      `const __observeInterval = (scope, delayMs, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let tick = 0; const intervalId = globalThis.setInterval(() => { tick += 1; callback(tick); }, Math.max(0, delayMs)); __addRuntimeObservationCleanupHelper(world, observationId, () => globalThis.clearInterval(intervalId)); return observationId; };`,
    );
    if (features.pointer) {
      lines.push(
        `const __snapshotPointer = () => ({ screenX: world.input.pointerScreenX, screenY: world.input.pointerScreenY, down: world.input.pointerDown, pressed: world.input.pointerPressed, released: world.input.pointerReleased });`,
      );
      lines.push(
        `const __snapshotKeyboard = () => ({ version: world.input.keyboardVersion, ...world.input.keyboardEvent });`,
      );
      lines.push(
        `const __observeInputEvent = (scope, eventName, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousPointer = null; let previousKeyboard = null; __setRuntimeObservationTickHelper(world, observationId, () => { const nextPointer = __snapshotPointer(); const nextKeyboard = __snapshotKeyboard(); if (!initialized) { initialized = true; previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } if (eventName === "pointermove" || eventName === "pointerdown" || eventName === "pointerup") { const moved = nextPointer.screenX !== previousPointer.screenX || nextPointer.screenY !== previousPointer.screenY; const downChanged = nextPointer.down !== previousPointer.down; const shouldEmit = eventName === "pointermove" ? moved : eventName === "pointerdown" ? nextPointer.pressed : nextPointer.released; if (!shouldEmit) { previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } callback({ type: eventName, current: nextPointer, previous: previousPointer, moved, downChanged, pressed: nextPointer.pressed, released: nextPointer.released, key: "", code: "", altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false }); previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } if (nextKeyboard.version === previousKeyboard.version || nextKeyboard.type !== eventName) { previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } callback({ type: eventName, current: null, previous: null, moved: false, downChanged: false, pressed: false, released: false, key: nextKeyboard.key, code: nextKeyboard.code, altKey: nextKeyboard.altKey, ctrlKey: nextKeyboard.ctrlKey, metaKey: nextKeyboard.metaKey, shiftKey: nextKeyboard.shiftKey, repeat: nextKeyboard.repeat }); previousPointer = nextPointer; previousKeyboard = nextKeyboard; }); return observationId; };`,
      );
    }
  }
  lines.push(`const __resolveRuntimeObjectEntity = (item) => item?.entity ?? null;`);
  lines.push(
    `const __readRuntimeObjectStore = (item, root, key, fallback) => { const base = root === "fsm.context" ? item?.fsm?.context : item?.state; return base?.[key] ?? fallback; };`,
  );
  lines.push(
    `const __readRuntimeObjectComponent = (item, component, key, fallback) => item?.components?.[component]?.[key] ?? fallback;`,
  );
  lines.push(
    `const __writeRuntimeObjectStore = (item, root, key, value) => { if (item == null) return; if (root === "fsm.context") { item.fsm.context[key] = value; return; } item.state[key] = value; };`,
  );
  lines.push(
    `const __isOverlapping = (entity, target) => !!world.spatial.entitiesOverlap?.(entity, target);`,
  );
  if (features.pipe) {
    lines.push(
      `const __resolvePipeTargetEntity = (value) => { if (value == null) return null; if (typeof value === "number") return value; if (typeof value === "object" && "target" in value) return value.target ?? null; return __resolveRuntimeObjectEntity(value); };`,
    );
  }
  if (features.fsm) {
    lines.push(
      `const __registerStateMachine = (definition) => __registerRuntimeStateMachineHelper(world, definition);`,
    );
    lines.push(
      `const __attachEntityStateMachine = (entity, machineId, context) => __attachRuntimeEntityStateMachineHelper(world, entity, machineId, undefined, context);`,
    );
    lines.push(
      `const __registerEntityStateLifecycle = (entity, hooks) => __registerRuntimeEntityStateLifecycleHelper(world, entity, hooks);`,
    );
    lines.push(
      `const __sendState = (entity, event, payload) => __sendRuntimeEntityStateEventHelper(world, entity, event, payload);`,
    );
    lines.push(
      `const __currentState = (entity) => __resolveRuntimeEntityStateHelper(world, entity);`,
    );
    lines.push(`const __stateChanges = (entity) => ({ __kind: "stateChanges", entity });`);
    lines.push(
      `const __matchesState = (entity, state) => __matchesRuntimeEntityStateHelper(world, entity, state);`,
    );
  }
  if (features.pathFollow) {
    lines.push(
      `const __registerRuntimePath = (points) => __registerRuntimePathHelper(world, points);`,
    );
    lines.push(
      `const __startPath = (entity, distance) => __startRuntimePathHelper(world, entity, distance);`,
    );
    lines.push(`const __stopPath = (entity) => __stopRuntimePathHelper(world, entity);`);
    lines.push(`const __pathPosition = (entity) => __getRuntimePathPositionHelper(world, entity);`);
    lines.push(`const __pathHeading = (entity) => __getRuntimePathHeadingHelper(world, entity);`);
    lines.push(`const __pathSegment = (entity) => __getRuntimePathSegmentHelper(world, entity);`);
    lines.push(`const __pathActive = (entity) => __isRuntimePathActiveHelper(world, entity);`);
    lines.push(`const __pathComplete = (entity) => __isRuntimePathCompleteHelper(world, entity);`);
  }
  if (features.raycast) {
    lines.push(`const __raycast = (query) => __raycastRuntimeEntitiesHelper(__runtime, query);`);
  }
  lines.push(
    `const __query = (target, predicate) => { const values = Array.isArray(target) ? target.filter((value) => value != null) : target == null ? [] : [target]; return predicate ? values.filter(predicate) : values; };`,
  );
  lines.push(
    `const __queryChanges = (current, previous) => { const previousKeys = new Set(previous.map((value) => value?.entity ?? value)); const currentKeys = new Set(current.map((value) => value?.entity ?? value)); return { current, added: current.filter((value) => !previousKeys.has(value?.entity ?? value)), removed: previous.filter((value) => !currentKeys.has(value?.entity ?? value)) }; };`,
  );
  if (features.pointer) {
    lines.push(
      `const __hitsPointer = (entity) => __pointerHitsRuntimeEntityHelper(__runtime, entity);`,
    );
  }
  lines.push(`const __cameraEntity = __getPrimaryCameraEntityHelper(__runtime);`);
  lines.push(`const __addFrameSystem = (system) => __addFrameSystemHelper(__runtime, system);`);
  lines.push(
    `const __setEntityUpdate = (entity, handler) => __setRuntimeEntityUpdateHelper(__runtime, entity, handler);`,
  );
  lines.push(
    `const __runEntityUpdateSystem = (entity) => __runRuntimeEntityUpdateHelper(__runtime, entity);`,
  );
  lines.push(
    `const __overlap = (entity, target, value) => __isOverlapping(entity, target) ? [value] : [];`,
  );
  lines.push(
    `const __beginRepeatedRenderFrame = (entity) => __beginRepeatedRenderFrameHelper(__runtime, entity);`,
  );
  lines.push(
    `const __reconcileRepeatedEntity = (entity, key, templateKey, createEntity, updateEntity) => __reconcileRepeatedEntityHelper(__runtime, entity, key, templateKey, createEntity, updateEntity);`,
  );
  lines.push(
    `const __endRepeatedRenderFrame = (entity) => __endRepeatedRenderFrameHelper(__runtime, entity);`,
  );

  return lines.join("\n");
}

export function generateCameraSetup(program: LoweredProgramModel): string {
  const camera = program.config?.camera;
  if (!camera?.target) {
    return "";
  }

  const lines = [`CameraFollow.target[__cameraEntity] = ${camera.target};`];
  const configuredSpace =
    program.config?.space?.kind === "string-literal" ? program.config.space.value : "world3d";
  const secondaryAxis = configuredSpace === "world3d" ? "Z" : "Y";
  const minSecondary = secondaryAxis === "Y" ? camera.minY : camera.minZ;
  const maxSecondary = secondaryAxis === "Y" ? camera.maxY : camera.maxZ;
  if (
    camera.minX !== undefined &&
    camera.maxX !== undefined &&
    minSecondary !== undefined &&
    maxSecondary !== undefined
  ) {
    lines.push(
      `CameraBounds.enabled[__cameraEntity] = 1;`,
      `CameraBounds.minX[__cameraEntity] = ${camera.minX};`,
      `CameraBounds.maxX[__cameraEntity] = ${camera.maxX};`,
      `CameraBounds.min${secondaryAxis}[__cameraEntity] = ${minSecondary};`,
      `CameraBounds.max${secondaryAxis}[__cameraEntity] = ${maxSecondary};`,
    );
  }

  return lines.join("\n");
}

function emitRuntimeConfigExpression(
  expression: LoweredExpression | undefined,
  fallback: string,
): string {
  if (!expression) {
    return fallback;
  }

  switch (expression.kind) {
    case "string-literal":
      return JSON.stringify(expression.value);
    case "number-literal":
      return String(expression.value);
    case "boolean-literal":
      return expression.value ? "true" : "false";
    case "identifier":
      return expression.name;
    case "raw":
      return expression.text;
    default:
      return fallback;
  }
}

function generateDebugRuntimeOption(config: LoweredProgramModel["config"]): string {
  const debug = config?.debug;
  if (!debug) {
    return "";
  }

  const fields = [
    debug.overlaps !== undefined ? `overlaps: ${debug.overlaps ? "true" : "false"}` : "",
    debug.overlapsVerbose !== undefined
      ? `overlapsVerbose: ${debug.overlapsVerbose ? "true" : "false"}`
      : "",
    debug.inspector !== undefined ? `inspector: ${debug.inspector ? "true" : "false"}` : "",
  ].filter(Boolean);

  return fields.length > 0 ? `debug: { ${fields.join(", ")} }` : "";
}

function generateHudRuntimeOption(config: LoweredProgramModel["config"]): string {
  const hud = config?.hud;
  if (!hud) {
    return "";
  }

  const joystick = hud.joystick
    ? `joystick: { ${[
        hud.joystick.base !== undefined ? `baseSrc: ${JSON.stringify(hud.joystick.base)}` : "",
        hud.joystick.thumb !== undefined ? `thumbSrc: ${JSON.stringify(hud.joystick.thumb)}` : "",
        hud.joystick.size !== undefined ? `size: ${hud.joystick.size}` : "",
      ]
        .filter(Boolean)
        .join(", ")} }`
    : "";

  const tutorial = hud.tutorial
    ? `tutorial: { ${[
        hud.tutorial.sprite !== undefined
          ? `spriteSrc: ${JSON.stringify(hud.tutorial.sprite)}`
          : "",
        hud.tutorial.frameWidth !== undefined ? `frameWidth: ${hud.tutorial.frameWidth}` : "",
        hud.tutorial.frameHeight !== undefined ? `frameHeight: ${hud.tutorial.frameHeight}` : "",
        hud.tutorial.speed !== undefined ? `speed: ${hud.tutorial.speed}` : "",
        hud.tutorial.delay !== undefined ? `delay: ${hud.tutorial.delay}` : "",
        hud.tutorial.initialDelay !== undefined ? `initialDelay: ${hud.tutorial.initialDelay}` : "",
        hud.tutorial.repeatDelay !== undefined ? `repeatDelay: ${hud.tutorial.repeatDelay}` : "",
      ]
        .filter(Boolean)
        .join(", ")} }`
    : "";

  const fields = [joystick, tutorial].filter(Boolean);
  return fields.length > 0 ? `hud: { ${fields.join(", ")} }` : "";
}
