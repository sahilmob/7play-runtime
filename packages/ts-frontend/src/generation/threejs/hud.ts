import type { LoweredEntityModel, LoweredProgramModel, LoweredTutorial } from "@/lowered-model";
import { wrapRepeatedRenderFrame } from "./shared";

const JOYSTICK_DEADZONE = 0.18;

export function generateHudEntities(
  program: LoweredProgramModel,
  bindingMap: ReadonlyMap<string, string>,
): string {
  const lines: string[] = [];

  for (const entity of collectJoystickEntities(program.root)) {
    const binding = bindingMap.get(entity.path) ?? entity.name;
    lines.push(generateJoystickEntities(binding));
  }

  for (const tutorial of program.tutorials) {
    lines.push(generateTutorialEntity(tutorial, bindingMap));
  }

  return lines.filter(Boolean).join("\n\n");
}

function collectJoystickEntities(root: LoweredEntityModel): LoweredEntityModel[] {
  const entities: LoweredEntityModel[] = [];

  const visit = (entity: LoweredEntityModel) => {
    if (entity.features.interactions.joystick) {
      entities.push(entity);
    }
    for (const child of entity.children.values()) {
      visit(child);
    }
  };

  visit(root);
  return entities;
}

function generateJoystickEntities(binding: string): string {
  const pad = `__joystick_pad_${binding}`;
  const base = `__joystick_base_${binding}`;
  const thumb = `__joystick_thumb_${binding}`;
  const originX = `__joystick_origin_${binding}_x`;
  const originY = `__joystick_origin_${binding}_y`;
  const radius = `__joystick_radius_${binding}`;
  const size = `__joystick_size_${binding}`;
  const active = `__joystick_active_${binding}`;
  const setIntent = `__setJoystickIntent_${binding}`;

  return [
    `const ${size} = world.assets.hud?.joystick?.size ?? DEFAULT_JOYSTICK_SIZE;`,
    `const ${radius} = ${size} / 2;`,
    `let ${originX} = 0;`,
    `let ${originY} = 0;`,
    `let ${active} = false;`,
    `const ${pad} = __createRuntimeEntity(new Group());`,
    ...buildOverlayBaseLines(pad),
    `Position.x[${pad}] = renderer.domElement.clientWidth / 2;`,
    `Position.y[${pad}] = renderer.domElement.clientHeight / 2;`,
    `Size.width[${pad}] = renderer.domElement.clientWidth;`,
    `Size.height[${pad}] = renderer.domElement.clientHeight;`,
    `Anchor.x[${pad}] = 0.5;`,
    `Anchor.y[${pad}] = 0.5;`,
    `Overlay.zIndex[${pad}] = 40;`,
    `RuntimeFlags.alive[${pad}] = 1;`,
    `RuntimeFlags.visible[${pad}] = 1;`,
    `const ${base} = __createRuntimeEntity(new Group());`,
    ...buildOverlaySpriteBaseLines(base),
    `Sprite.source[${base}] = __internRuntimeString(world, world.assets.hud?.joystick?.baseSrc ?? createDefaultJoystickBaseSprite());`,
    `Size.width[${base}] = ${size};`,
    `Size.height[${base}] = ${size};`,
    `Anchor.x[${base}] = 0.5;`,
    `Anchor.y[${base}] = 0.5;`,
    `Overlay.zIndex[${base}] = 60;`,
    `RuntimeFlags.alive[${base}] = 1;`,
    `RuntimeFlags.visible[${base}] = 0;`,
    `const ${thumb} = __createRuntimeEntity(new Group());`,
    ...buildOverlaySpriteBaseLines(thumb),
    `Sprite.source[${thumb}] = __internRuntimeString(world, world.assets.hud?.joystick?.thumbSrc ?? createDefaultJoystickThumbSprite());`,
    `Size.width[${thumb}] = Math.round(${size} * 0.54);`,
    `Size.height[${thumb}] = Math.round(${size} * 0.54);`,
    `Anchor.x[${thumb}] = 0.5;`,
    `Anchor.y[${thumb}] = 0.5;`,
    `Overlay.zIndex[${thumb}] = 61;`,
    `RuntimeFlags.alive[${thumb}] = 1;`,
    `RuntimeFlags.visible[${thumb}] = 0;`,
    `const ${setIntent} = (__dx, __dy) => {`,
    `  const __distance = Math.hypot(__dx, __dy);`,
    `  const __scale = __distance > ${radius} ? ${radius} / __distance : 1;`,
    `  const __offsetX = __dx * __scale;`,
    `  const __offsetY = __dy * __scale;`,
    `  Position.x[${thumb}] = ${originX} + __offsetX;`,
    `  Position.y[${thumb}] = ${originY} + __offsetY;`,
    `  const __moveX = __offsetX / ${radius};`,
    `  const __moveY = -__offsetY / ${radius};`,
    `  world.input.moveX = __moveX;`,
    `  world.input.moveY = __moveY;`,
    `  world.input.moveActive = Math.hypot(__moveX, __moveY) > ${JOYSTICK_DEADZONE};`,
    `};`,
    `addComponent(world, Updatable, ${pad});`,
    `__setEntityUpdate(${pad}, () => {\n${indentLines(
      wrapRepeatedRenderFrame(
        pad,
        [
          `Position.x[${pad}] = renderer.domElement.clientWidth / 2;`,
          `Position.y[${pad}] = renderer.domElement.clientHeight / 2;`,
          `Size.width[${pad}] = renderer.domElement.clientWidth;`,
          `Size.height[${pad}] = renderer.domElement.clientHeight;`,
          `if (world.input.pointerPressed) {`,
          `  ${active} = true;`,
          `  ${originX} = world.input.pointerScreenX;`,
          `  ${originY} = world.input.pointerScreenY;`,
          `  Position.x[${base}] = ${originX};`,
          `  Position.y[${base}] = ${originY};`,
          `  Position.x[${thumb}] = ${originX};`,
          `  Position.y[${thumb}] = ${originY};`,
          `  RuntimeFlags.visible[${base}] = 1;`,
          `  RuntimeFlags.visible[${thumb}] = 1;`,
          `  ${setIntent}(0, 0);`,
          `}`,
          `if (${active} && world.input.pointerDown) {`,
          `  ${setIntent}(world.input.pointerScreenX - ${originX}, world.input.pointerScreenY - ${originY});`,
          `}`,
          `if (${active} && world.input.pointerReleased) {`,
          `  ${active} = false;`,
          `  RuntimeFlags.visible[${base}] = 0;`,
          `  RuntimeFlags.visible[${thumb}] = 0;`,
          `  world.input.moveX = 0;`,
          `  world.input.moveY = 0;`,
          `  world.input.moveActive = false;`,
          `}`,
        ].join("\n"),
      ),
    )}\n});`,
  ].join("\n");
}

function generateTutorialEntity(
  tutorial: LoweredTutorial,
  bindingMap: ReadonlyMap<string, string>,
): string {
  const binding = `__tutorial_${sanitizeTutorialName(tutorial.name)}`;
  const targetBinding = tutorial.target
    ? (bindingMap.get(tutorial.target) ?? tutorial.target)
    : undefined;
  const frameWidth =
    tutorial.frameWidth ??
    `(world.assets.hud?.tutorial?.frameWidth ?? DEFAULT_TUTORIAL_FRAME_WIDTH)`;
  const frameHeight =
    tutorial.frameHeight ??
    `(world.assets.hud?.tutorial?.frameHeight ?? DEFAULT_TUTORIAL_FRAME_HEIGHT)`;
  const fps = tutorial.speed ?? `(world.assets.hud?.tutorial?.speed ?? DEFAULT_TUTORIAL_FPS)`;
  const sprite =
    tutorial.sprite !== undefined
      ? JSON.stringify(tutorial.sprite)
      : `(world.assets.hud?.tutorial?.spriteSrc ?? createDefaultTutorialSpriteSheet())`;
  const initialDelay = buildTutorialDelayExpression(tutorial, "initial");
  const repeatDelay = buildTutorialDelayExpression(tutorial, "repeat");
  const visible = tutorial.visible ?? true;
  const positionLines = buildTutorialPositionLines(binding, tutorial, targetBinding);

  return [
    `const ${binding} = __createRuntimeEntity(new Group());`,
    `const ${binding}_initialVisible = ${visible ? "true" : "false"};`,
    `let ${binding}_visibleSince = ${binding}_initialVisible ? world.time.elapsed : undefined;`,
    `let ${binding}_hasShown = ${binding}_initialVisible && ${initialDelay} <= 0;`,
    ...(targetBinding
      ? [`const ${binding}_world = new Vector3();`, `const ${binding}_projected = new Vector3();`]
      : []),
    ...buildOverlaySpriteBaseLines(binding),
    `Sprite.source[${binding}] = __internRuntimeString(world, ${sprite});`,
    `Size.width[${binding}] = ${frameWidth};`,
    `Size.height[${binding}] = ${frameHeight};`,
    `Anchor.x[${binding}] = 0.5;`,
    `Anchor.y[${binding}] = 1;`,
    `Overlay.zIndex[${binding}] = 55;`,
    `Sprite.frameWidth[${binding}] = ${frameWidth};`,
    `Sprite.frameHeight[${binding}] = ${frameHeight};`,
    `Sprite.fps[${binding}] = ${fps};`,
    `RuntimeFlags.alive[${binding}] = 1;`,
    `RuntimeFlags.visible[${binding}] = ${binding}_initialVisible && ${initialDelay} <= 0 ? 1 : 0;`,
    `addComponent(world, Updatable, ${binding});`,
    `__setEntityUpdate(${binding}, () => {\n${indentLines(
      wrapRepeatedRenderFrame(
        binding,
        [
          `const __visible = ${visible ? "true" : "false"};`,
          `if (!__visible) {`,
          `  ${binding}_visibleSince = undefined;`,
          `  RuntimeFlags.visible[${binding}] = 0;`,
          `} else {`,
          `  ${binding}_visibleSince ??= world.time.elapsed;`,
          `  const __delay = ${binding}_hasShown ? ${repeatDelay} : ${initialDelay};`,
          `  const __alreadyVisible = RuntimeFlags.visible[${binding}] === 1;`,
          `  RuntimeFlags.visible[${binding}] = __alreadyVisible || world.time.elapsed - ${binding}_visibleSince >= __delay ? 1 : 0;`,
          `  if (RuntimeFlags.visible[${binding}] === 1) {`,
          `    ${binding}_hasShown = true;`,
          `  }`,
          `}`,
          ...positionLines,
        ].join("\n"),
      ),
    )}\n});`,
  ].join("\n");
}

function buildOverlayBaseLines(binding: string): string[] {
  return [
    `addComponent(world, Space, ${binding});`,
    `addComponent(world, Overlay, ${binding});`,
    `Overlay.screen[${binding}] = 1;`,
    `addComponent(world, Size, ${binding});`,
    `addComponent(world, Anchor, ${binding});`,
    `addComponent(world, RuntimeFlags, ${binding});`,
  ];
}

function buildOverlaySpriteBaseLines(binding: string): string[] {
  return [...buildOverlayBaseLines(binding), `addComponent(world, Sprite, ${binding});`];
}

function buildTutorialDelayExpression(
  tutorial: LoweredTutorial,
  kind: "initial" | "repeat",
): string {
  const explicit = kind === "initial" ? tutorial.initialDelay : tutorial.repeatDelay;
  if (explicit !== undefined) {
    return `${explicit}`;
  }
  if (tutorial.delay !== undefined) {
    return `${tutorial.delay}`;
  }
  const runtimeField = kind === "initial" ? "initialDelay" : "repeatDelay";
  return `(world.assets.hud?.tutorial?.${runtimeField} ?? world.assets.hud?.tutorial?.delay ?? 0)`;
}

function buildTutorialPositionLines(
  binding: string,
  tutorial: LoweredTutorial,
  targetBinding: string | undefined,
): string[] {
  if (targetBinding) {
    return [
      `const ${binding}_object = world.registry.getObject3D(${targetBinding});`,
      `if (${binding}_object) {`,
      `  ${binding}_object.updateWorldMatrix(true, true);`,
      `  ${binding}_object.getWorldPosition(${binding}_world);`,
      `  ${binding}_projected.copy(${binding}_world).project(__runtime.camera);`,
      `  Position.x[${binding}] = ((${binding}_projected.x + 1) * 0.5) * renderer.domElement.clientWidth;`,
      `  Position.y[${binding}] = Math.max(88, ((1 - ${binding}_projected.y) * 0.5) * renderer.domElement.clientHeight - 160);`,
      `}`,
    ];
  }

  if (tutorial.anchorJoystick) {
    return [
      `Position.x[${binding}] = renderer.domElement.clientWidth * 0.5;`,
      `Position.y[${binding}] = renderer.domElement.clientHeight * 0.82;`,
    ];
  }

  return [
    `Position.x[${binding}] = renderer.domElement.clientWidth * 0.5;`,
    `Position.y[${binding}] = renderer.domElement.clientHeight * 0.86;`,
  ];
}

function sanitizeTutorialName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, "_");
}

function indentLines(source: string): string {
  return source
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
}
