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
    `import { Position, Rotation, ${features.raycast ? "Raycastable, " : ""}RuntimeFlags, Scale, Transform, Updatable } from "@7play/three-runtime/runtime/components/core";`,
    `import { CameraBounds, CameraFollow } from "@7play/three-runtime/runtime/components/camera";`,
    `import { attachRenderSync } from "@7play/three-runtime/runtime/render-sync";`,
  ];

  if (features.touch || features.drag || features.joystick) {
    imports.push(
      `import { ${[
        features.touch
          ? "Touchable, TouchState, registerTouchBlock as __registerTouchBlockHelper, registerTouchStartHandler as __registerTouchStartHandlerHelper"
          : "",
        features.drag || features.joystick
          ? "Draggable, DragFollowPointer, DragState, registerDragBooleanFlag as __registerDragBooleanFlagHelper, registerDragHandlers as __registerDragHandlersHelper"
          : "",
      ]
        .filter(Boolean)
        .join(", ")} } from "@7play/three-runtime/runtime/components/interaction";`,
    );
  }

  if (features.joystick) {
    imports.push(
      `import { JoystickControl, JoystickState } from "@7play/three-runtime/runtime/components/controller";`,
    );
    imports.push(`import { attachController } from "@7play/three-runtime/runtime/controller";`);
  }

  if (features.overlap) {
    imports.push(
      `import { OverlapLifecycle, registerOverlapBooleanFlag as __registerOverlapBooleanFlagHelper, registerOverlapEnter as __registerOverlapEnterHelper, registerOverlapExit as __registerOverlapExitHelper, registerOverlapWhile as __registerOverlapWhileHelper } from "@7play/three-runtime/runtime/components/interaction";`,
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

  if (features.fsm) {
    imports.push(
      `import { attachRuntimeEntityStateMachine as __attachRuntimeEntityStateMachineHelper, matchesRuntimeEntityState as __matchesRuntimeEntityStateHelper, registerRuntimeEntityStateLifecycle as __registerRuntimeEntityStateLifecycleHelper, registerRuntimeStateMachine as __registerRuntimeStateMachineHelper, sendRuntimeEntityStateEvent as __sendRuntimeEntityStateEventHelper } from "@7play/three-runtime/runtime/fsm/entity";`,
    );
  }

  imports.push(
    `import { beginRepeatedRenderFrame as __beginRepeatedRenderFrameHelper, endRepeatedRenderFrame as __endRepeatedRenderFrameHelper, reconcileRepeatedEntity as __reconcileRepeatedEntityHelper } from "@7play/three-runtime/runtime/repeated-render";`,
  );

  if (features.raycast) {
    imports.push(
      `import { raycastRuntimeEntities as __raycastRuntimeEntitiesHelper } from "@7play/three-runtime/runtime/spatial";`,
    );
  }

  if (features.sound) {
    imports.push(`import { attachSound } from "@7play/three-runtime/runtime/sound";`);
  }

  if (features.touch) {
    imports.push(`import { attachTouch } from "@7play/three-runtime/runtime/touch";`);
  }

  if (features.drag || features.joystick) {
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
  if (features.sound) {
    lines.push(`attachSound(__runtime);`);
  }
  if (features.touch) {
    lines.push(`attachTouch(__runtime);`);
  }
  if (features.drag || features.joystick) {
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
  lines.push(`const __resolveRuntimeObjectEntity = (item) => item?.entity ?? null;`);
  lines.push(
    `const __readRuntimeObjectState = (item, key, fallback) => item?.state?.[key] ?? fallback;`,
  );
  lines.push(
    `const __writeRuntimeObjectState = (item, key, value) => { if (item != null) item.state[key] = value; };`,
  );
  lines.push(
    `const __isOverlapping = (entity, target) => !!world.spatial.entitiesOverlap?.(entity, target);`,
  );
  if (features.fsm) {
    lines.push(
      `const __registerStateMachine = (definition) => __registerRuntimeStateMachineHelper(world, definition);`,
    );
    lines.push(
      `const __attachEntityStateMachine = (entity, machineId) => __attachRuntimeEntityStateMachineHelper(world, entity, machineId);`,
    );
    lines.push(
      `const __registerEntityStateLifecycle = (entity, hooks) => __registerRuntimeEntityStateLifecycleHelper(world, entity, hooks);`,
    );
    lines.push(
      `const __sendState = (entity, event) => __sendRuntimeEntityStateEventHelper(world, entity, event);`,
    );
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
  lines.push(`const __cameraEntity = __getPrimaryCameraEntityHelper(__runtime);`);
  lines.push(`const __addFrameSystem = (system) => __addFrameSystemHelper(__runtime, system);`);
  lines.push(
    `const __setEntityUpdate = (entity, handler) => __setRuntimeEntityUpdateHelper(__runtime, entity, handler);`,
  );
  lines.push(
    `const __runEntityUpdateSystem = (entity) => __runRuntimeEntityUpdateHelper(__runtime, entity);`,
  );
  if (features.touch) {
    lines.push(
      `const __registerTouchStartHandler = (entity, handler) => __registerTouchStartHandlerHelper(world, entity, handler);`,
    );
    lines.push(
      `const __registerTouchBlock = (entity, blockStore, blockIndex) => __registerTouchBlockHelper(world, entity, blockStore, blockIndex);`,
    );
  }
  if (features.drag || features.joystick) {
    lines.push(
      `const __registerDragHandlers = (entity, handlers) => __registerDragHandlersHelper(world, entity, handlers);`,
    );
    lines.push(
      `const __registerDragBooleanFlag = (entity, flagStore, flagIndex) => __registerDragBooleanFlagHelper(world, entity, flagStore, flagIndex);`,
    );
  }
  if (features.overlap) {
    lines.push(
      `const __registerOverlapEnter = (entity, target, callback) => __registerOverlapEnterHelper(world, entity, target, callback);`,
    );
    lines.push(
      `const __registerOverlapExit = (entity, target, callback) => __registerOverlapExitHelper(world, entity, target, callback);`,
    );
    lines.push(
      `const __registerOverlapBooleanFlag = (entity, target, flagStore, flagIndex, options) => __registerOverlapBooleanFlagHelper(world, entity, target, flagStore, flagIndex, options);`,
    );
    lines.push(
      `const __registerOverlapWhile = (entity, target, callback) => __registerOverlapWhileHelper(world, entity, target, callback);`,
    );
  }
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
