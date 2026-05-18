import type { Config } from "@/generated/ast";
import type { ThreeJsRuntimeFeatures } from "@/three-d/lowering/types";
import { stringify } from "@/lib/helpers";
import { getEntityBinding } from "@/generation/backends/threejs/shared";

export function generateRuntimeImports(
  features: ThreeJsRuntimeFeatures,
  options?: {
    motion?: boolean;
    screenSpace?: boolean;
  },
): string[] {
  const imports = [
    `import { createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, destroyRuntimeEntity as __destroyRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper } from "@7play/three-runtime/runtime/core";`,
    `import { addFrameSystem as __addFrameSystemHelper, runRuntimeEntityUpdate as __runRuntimeEntityUpdateHelper, setRuntimeEntityUpdate as __setRuntimeEntityUpdateHelper } from "@7play/three-runtime/runtime/systems";`,
    `import { Position, Rotation, RuntimeFlags, Scale, Transform, Updatable } from "@7play/three-runtime/runtime/components/core";`,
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
  if (features.overlap || features.drag || features.touch) {
    // no-op grouping point; imports above keep generated code on shared runtime registries
  }

  if (features.models || features.tint) {
    imports.push(
      `import { ${[features.models ? "ModelRef" : "", features.tint ? "Tint" : ""]
        .filter(Boolean)
        .join(", ")} } from "@7play/three-runtime/runtime/components/render";`,
    );
  }
  if (features.animation) {
    imports.push(
      `import { AnimationSelection } from "@7play/three-runtime/runtime/components/animation";`,
    );
  }
  if (features.repeatedRender) {
    imports.push(
      `import { beginRepeatedRenderFrame as __beginRepeatedRenderFrameHelper, endRepeatedRenderFrame as __endRepeatedRenderFrameHelper, reconcileOwnedEntity as __reconcileOwnedEntityHelper, reconcileRepeatedEntity as __reconcileRepeatedEntityHelper } from "@7play/three-runtime/runtime/repeated-render";`,
    );
  }
  if (features.models || features.animation || features.tint) {
    imports.push(`import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`);
  }
  if (features.stringState || features.models || features.tint || options?.screenSpace) {
    imports.push(
      `import { internRuntimeString as __internRuntimeString, resolveRuntimeString as __resolveRuntimeString } from "@7play/three-runtime/runtime/string-table";`,
    );
  }
  if (options?.motion) {
    imports.push(
      `import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "@7play/three-runtime/runtime/components/motion";`,
    );
    imports.push(`import { attachMotion } from "@7play/three-runtime/runtime/motion";`);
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
  if (options?.screenSpace) {
    imports.push(
      `import { ScreenRect, ScreenSpace, ScreenSprite } from "@7play/three-runtime/runtime/components/screen";`,
    );
    imports.push(`import { attachScreenSpace } from "@7play/three-runtime/runtime/screen-space";`);
    imports.push(
      `import { createDefaultJoystickBaseSprite, createDefaultJoystickThumbSprite, createDefaultTutorialSpriteSheet, DEFAULT_JOYSTICK_SIZE, DEFAULT_TUTORIAL_FPS, DEFAULT_TUTORIAL_FRAME_HEIGHT, DEFAULT_TUTORIAL_FRAME_WIDTH } from "@7play/three-runtime/runtime/default-hud";`,
    );
  }

  return imports;
}

export function generateRuntimeBinding(
  config: Config | undefined,
  features: ThreeJsRuntimeFeatures,
  options?: {
    motion?: boolean;
    screenSpace?: boolean;
  },
): string {
  const runtimeOptions = [
    `background: ${stringify(config?.background ?? "black")}`,
    `view: ${stringify(config?.view ?? "default")}`,
    generateDebugRuntimeOption(config),
    generateHudRuntimeOption(config),
  ]
    .filter(Boolean)
    .join(", ");
  const lines = [`const __runtime = createCoreRuntime({ ${runtimeOptions} });`];
  lines.push(`attachRenderSync(__runtime);`);

  if (features.models || features.animation || features.tint) {
    lines.push(`attachModelAssets(__runtime);`);
  }
  if (options?.motion) {
    lines.push(`attachMotion(__runtime);`);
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
  if (options?.screenSpace) {
    lines.push(`attachScreenSpace(__runtime);`);
  }

  const destructured = [`  world,`, `  renderer,`, `  start: __start,`];

  lines.push(`const {`);
  lines.push(...destructured);
  lines.push(`} = __runtime;`);
  if (features.overlap) {
    lines.push(`const { entitiesOverlap: __entitiesOverlap } = world.spatial;`);
  }
  if (features.sound || features.models || features.animation) {
    lines.push(`const {`);
    if (features.sound) {
      lines.push(`  audioListener,`);
      lines.push(`  soundBuffers: __soundBuffers,`);
      lines.push(`  createSoundController: __createSoundController,`);
      lines.push(`  loadSoundAssets: __loadSoundAssets,`);
    }
    if (features.models || features.animation) {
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
    `const __destroyEntity = (entity) => __destroyRuntimeEntityHelper(__runtime, entity);`,
  );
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
  if (features.repeatedRender) {
    lines.push(
      `const __reconcileOwnedEntity = (entity, key, templateKey, createEntity, updateEntity) => __reconcileOwnedEntityHelper(__runtime, entity, key, templateKey, createEntity, updateEntity);`,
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
  }
  return lines.join("\n");
}

function generateDebugRuntimeOption(config: Config | undefined): string {
  const debug = (
    config as Config & {
      debug?: { overlaps?: boolean; overlapsVerbose?: boolean; inspector?: boolean };
    }
  )?.debug;
  if (!debug || (!debug.overlaps && !debug.overlapsVerbose && !debug.inspector)) {
    return "";
  }
  return `debug: { ${[
    debug.overlaps ? `overlaps: true` : "",
    debug.overlapsVerbose ? `overlapsVerbose: true` : "",
    debug.inspector ? `inspector: true` : "",
  ]
    .filter(Boolean)
    .join(", ")} }`;
}

function generateHudRuntimeOption(config: Config | undefined): string {
  if (!config) {
    return "";
  }
  const hud = (
    config as Config & {
      hud?: {
        joystick?: { base?: string; thumb?: string; size?: number };
        tutorial?: {
          sprite?: string;
          frameWidth?: number;
          frameHeight?: number;
          speed?: number;
          initialDelay?: number;
          repeatDelay?: number;
          delay?: number;
        };
      };
    }
  ).hud;
  if (!hud?.joystick && !hud?.tutorial) {
    return "";
  }

  const sections: string[] = [];
  if (hud.joystick) {
    sections.push(
      `joystick: { ${[
        `baseSrc: ${stringify(hud.joystick.base)}`,
        `thumbSrc: ${stringify(hud.joystick.thumb)}`,
        hud.joystick.size !== undefined ? `size: ${hud.joystick.size}` : "",
      ]
        .filter(Boolean)
        .join(", ")} }`,
    );
  }
  if (hud.tutorial) {
    sections.push(
      `tutorial: { ${[
        `spriteSrc: ${stringify(hud.tutorial.sprite)}`,
        `frameWidth: ${hud.tutorial.frameWidth}`,
        `frameHeight: ${hud.tutorial.frameHeight}`,
        hud.tutorial.speed !== undefined ? `speed: ${hud.tutorial.speed}` : "",
        hud.tutorial.initialDelay !== undefined ? `initialDelay: ${hud.tutorial.initialDelay}` : "",
        hud.tutorial.repeatDelay !== undefined ? `repeatDelay: ${hud.tutorial.repeatDelay}` : "",
        hud.tutorial.delay !== undefined ? `delay: ${hud.tutorial.delay}` : "",
      ]
        .filter(Boolean)
        .join(", ")} }`,
    );
  }
  return `hud: { ${sections.join(", ")} }`;
}

export function generateCameraSetup(config: Config | undefined): string {
  const target = config?.camera?.target?.ref;
  if (!target) {
    return "";
  }

  const bounds = config.camera;
  const lines = [`CameraFollow.target[__cameraEntity] = ${getEntityBinding(target)};`];
  if (
    bounds?.minX !== undefined &&
    bounds.maxX !== undefined &&
    bounds.minZ !== undefined &&
    bounds.maxZ !== undefined
  ) {
    lines.push(
      `CameraBounds.enabled[__cameraEntity] = 1;`,
      `CameraBounds.minX[__cameraEntity] = ${bounds.minX};`,
      `CameraBounds.maxX[__cameraEntity] = ${bounds.maxX};`,
      `CameraBounds.minZ[__cameraEntity] = ${bounds.minZ};`,
      `CameraBounds.maxZ[__cameraEntity] = ${bounds.maxZ};`,
    );
  }
  return lines.join("\n");
}
