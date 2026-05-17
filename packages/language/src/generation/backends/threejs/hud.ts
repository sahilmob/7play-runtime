import { type Entity, type Program3D, type Tutorial3D } from "@/generated/ast";
import { buildBooleanExpression } from "./expressions";
import { getEntityBinding, resolveEntityBinding, type ThreeJsGenerationCtx } from "./shared";

const JOYSTICK_DEADZONE = 0.18;

export function generateHudEntities(program: Program3D, ctx: ThreeJsGenerationCtx): string {
  const lines: string[] = [];

  for (const entity of collectJoystickEntities(program.root, ctx)) {
    lines.push(generateJoystickEntities(entity));
  }

  for (const tutorial of program.tutorials?.items ?? []) {
    lines.push(generateTutorialEntity(tutorial, ctx));
  }

  return lines.filter(Boolean).join("\n\n");
}

function collectJoystickEntities(root: Entity, ctx: ThreeJsGenerationCtx): Entity[] {
  const entities: Entity[] = [];
  const visit = (entity: Entity) => {
    if (ctx.loweredProgram?.entities.get(entity)?.interactions.joystick) {
      entities.push(entity);
    }
    for (const child of entity.children ?? []) {
      visit(child);
    }
  };
  visit(root);
  return entities;
}

function generateJoystickEntities(entity: Entity): string {
  const binding = getEntityBinding(entity);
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
    ...buildScreenSpaceBaseLines(pad),
    `ScreenRect.x[${pad}] = renderer.domElement.clientWidth / 2;`,
    `ScreenRect.y[${pad}] = renderer.domElement.clientHeight / 2;`,
    `ScreenRect.width[${pad}] = renderer.domElement.clientWidth;`,
    `ScreenRect.height[${pad}] = renderer.domElement.clientHeight;`,
    `ScreenRect.anchorX[${pad}] = 0.5;`,
    `ScreenRect.anchorY[${pad}] = 0.5;`,
    `ScreenRect.zIndex[${pad}] = 40;`,
    `RuntimeFlags.alive[${pad}] = 1;`,
    `RuntimeFlags.visible[${pad}] = 1;`,
    `const ${base} = __createRuntimeEntity(new Group());`,
    ...buildScreenSpriteBaseLines(base),
    `ScreenSprite.source[${base}] = __internRuntimeString(world, world.assets.hud?.joystick?.baseSrc ?? createDefaultJoystickBaseSprite());`,
    `ScreenRect.width[${base}] = ${size};`,
    `ScreenRect.height[${base}] = ${size};`,
    `ScreenRect.anchorX[${base}] = 0.5;`,
    `ScreenRect.anchorY[${base}] = 0.5;`,
    `ScreenRect.zIndex[${base}] = 60;`,
    `RuntimeFlags.alive[${base}] = 1;`,
    `RuntimeFlags.visible[${base}] = 0;`,
    `const ${thumb} = __createRuntimeEntity(new Group());`,
    ...buildScreenSpriteBaseLines(thumb),
    `ScreenSprite.source[${thumb}] = __internRuntimeString(world, world.assets.hud?.joystick?.thumbSrc ?? createDefaultJoystickThumbSprite());`,
    `ScreenRect.width[${thumb}] = Math.round(${size} * 0.54);`,
    `ScreenRect.height[${thumb}] = Math.round(${size} * 0.54);`,
    `ScreenRect.anchorX[${thumb}] = 0.5;`,
    `ScreenRect.anchorY[${thumb}] = 0.5;`,
    `ScreenRect.zIndex[${thumb}] = 61;`,
    `RuntimeFlags.alive[${thumb}] = 1;`,
    `RuntimeFlags.visible[${thumb}] = 0;`,
    `const ${setIntent} = (__dx, __dy) => {`,
    `  const __distance = Math.hypot(__dx, __dy);`,
    `  const __scale = __distance > ${radius} ? ${radius} / __distance : 1;`,
    `  const __offsetX = __dx * __scale;`,
    `  const __offsetY = __dy * __scale;`,
    `  ScreenRect.x[${thumb}] = ${originX} + __offsetX;`,
    `  ScreenRect.y[${thumb}] = ${originY} + __offsetY;`,
    `  const __moveX = __offsetX / ${radius};`,
    `  const __moveZ = __offsetY / ${radius};`,
    `  world.input.moveX = __moveX;`,
    `  world.input.moveZ = __moveZ;`,
    `  world.input.moveActive = Math.hypot(__moveX, __moveZ) > ${JOYSTICK_DEADZONE};`,
    `};`,
    `addComponent(world, Updatable, ${pad});`,
    `__setEntityUpdate(${pad}, () => {`,
    ...indent(buildJoystickPadResizeLines(pad), 2),
    `  if (world.input.pointerPressed) {`,
    `    ${active} = true;`,
    `    ${originX} = world.input.pointerScreenX;`,
    `    ${originY} = world.input.pointerScreenY;`,
    `    ScreenRect.x[${base}] = ${originX};`,
    `    ScreenRect.y[${base}] = ${originY};`,
    `    ScreenRect.x[${thumb}] = ${originX};`,
    `    ScreenRect.y[${thumb}] = ${originY};`,
    `    RuntimeFlags.visible[${base}] = 1;`,
    `    RuntimeFlags.visible[${thumb}] = 1;`,
    `    ${setIntent}(0, 0);`,
    `  }`,
    `  if (${active} && world.input.pointerDown) {`,
    `    ${setIntent}(world.input.pointerScreenX - ${originX}, world.input.pointerScreenY - ${originY});`,
    `  }`,
    `  if (${active} && world.input.pointerReleased) {`,
    `    ${active} = false;`,
    ...indent(buildResetJoystickIntentLines(base, thumb), 4),
    `  }`,
    `});`,
  ].join("\n");
}

function generateTutorialEntity(tutorial: Tutorial3D, ctx: ThreeJsGenerationCtx): string {
  const binding = `__tutorial_${tutorial.name}`;
  const target = tutorial.target?.ref;
  const tutorialCtx = buildTutorialGenerationCtx(ctx, target);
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
  const visible = tutorial.visible ? buildBooleanExpression(tutorial.visible, tutorialCtx) : "true";
  const positionLines = buildTutorialPositionLines(binding, tutorial, target, tutorialCtx);

  return [
    `const ${binding} = __createRuntimeEntity(new Group());`,
    `const ${binding}_initialVisible = ${visible};`,
    `let ${binding}_visibleSince = ${binding}_initialVisible ? world.time.elapsed : undefined;`,
    `let ${binding}_hasShown = ${binding}_initialVisible && ${initialDelay} <= 0;`,
    ...(target
      ? [`const ${binding}_world = new Vector3();`, `const ${binding}_projected = new Vector3();`]
      : []),
    ...buildScreenSpriteBaseLines(binding),
    `ScreenSprite.source[${binding}] = __internRuntimeString(world, ${sprite});`,
    `ScreenRect.width[${binding}] = ${frameWidth};`,
    `ScreenRect.height[${binding}] = ${frameHeight};`,
    `ScreenRect.anchorX[${binding}] = 0.5;`,
    `ScreenRect.anchorY[${binding}] = 1;`,
    `ScreenRect.zIndex[${binding}] = 55;`,
    `ScreenSprite.frameWidth[${binding}] = ${frameWidth};`,
    `ScreenSprite.frameHeight[${binding}] = ${frameHeight};`,
    `ScreenSprite.fps[${binding}] = ${fps};`,
    `RuntimeFlags.alive[${binding}] = 1;`,
    `RuntimeFlags.visible[${binding}] = ${binding}_initialVisible && ${initialDelay} <= 0 ? 1 : 0;`,
    `addComponent(world, Updatable, ${binding});`,
    `__setEntityUpdate(${binding}, () => {`,
    `  const __visible = ${visible};`,
    `  if (!__visible) {`,
    `    ${binding}_visibleSince = undefined;`,
    `    RuntimeFlags.visible[${binding}] = 0;`,
    `  } else {`,
    `    ${binding}_visibleSince ??= world.time.elapsed;`,
    `    const __delay = ${binding}_hasShown ? ${repeatDelay} : ${initialDelay};`,
    `    const __alreadyVisible = RuntimeFlags.visible[${binding}] === 1;`,
    `    RuntimeFlags.visible[${binding}] = __alreadyVisible || world.time.elapsed - ${binding}_visibleSince >= __delay ? 1 : 0;`,
    `    if (RuntimeFlags.visible[${binding}] === 1) {`,
    `      ${binding}_hasShown = true;`,
    `    }`,
    `  }`,
    ...indent(positionLines, 2),
    `});`,
  ].join("\n");
}

function buildScreenSpaceBaseLines(binding: string): string[] {
  return [
    `addComponent(world, ScreenSpace, ${binding});`,
    `addComponent(world, ScreenRect, ${binding});`,
    `addComponent(world, RuntimeFlags, ${binding});`,
  ];
}

function buildScreenSpriteBaseLines(binding: string): string[] {
  return [...buildScreenSpaceBaseLines(binding), `addComponent(world, ScreenSprite, ${binding});`];
}

function buildJoystickPadResizeLines(binding: string): string[] {
  return [
    `ScreenRect.x[${binding}] = renderer.domElement.clientWidth / 2;`,
    `ScreenRect.y[${binding}] = renderer.domElement.clientHeight / 2;`,
    `ScreenRect.width[${binding}] = renderer.domElement.clientWidth;`,
    `ScreenRect.height[${binding}] = renderer.domElement.clientHeight;`,
  ];
}

function buildResetJoystickIntentLines(base: string, thumb: string): string[] {
  return [
    `RuntimeFlags.visible[${base}] = 0;`,
    `RuntimeFlags.visible[${thumb}] = 0;`,
    `world.input.moveX = 0;`,
    `world.input.moveZ = 0;`,
    `world.input.moveActive = false;`,
  ];
}

function buildTutorialGenerationCtx(
  ctx: ThreeJsGenerationCtx,
  target: Entity | undefined,
): ThreeJsGenerationCtx {
  if (!target) {
    return ctx;
  }

  return {
    ...ctx,
    entity: target,
    currentEntityBinding: resolveEntityBinding(target, ctx),
    loweredEntity: ctx.loweredProgram?.entities.get(target),
  };
}

function buildTutorialDelayExpression(tutorial: Tutorial3D, kind: "initial" | "repeat"): string {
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
  tutorial: Tutorial3D,
  target: Entity | undefined,
  ctx: ThreeJsGenerationCtx,
): string[] {
  if (target) {
    const targetBinding = resolveEntityBinding(target, ctx);
    return [
      `const ${binding}_object = world.registry.getObject3D(${targetBinding});`,
      `if (${binding}_object) {`,
      `  ${binding}_object.updateWorldMatrix(true, true);`,
      `  ${binding}_object.getWorldPosition(${binding}_world);`,
      `  ${binding}_projected.copy(${binding}_world).project(__runtime.camera);`,
      `  ScreenRect.x[${binding}] = ((${binding}_projected.x + 1) * 0.5) * renderer.domElement.clientWidth;`,
      `  ScreenRect.y[${binding}] = Math.max(88, ((1 - ${binding}_projected.y) * 0.5) * renderer.domElement.clientHeight - 160);`,
      `}`,
    ];
  }

  if (tutorial.anchorJoystick) {
    return [
      `ScreenRect.x[${binding}] = renderer.domElement.clientWidth * 0.5;`,
      `ScreenRect.y[${binding}] = renderer.domElement.clientHeight * 0.82;`,
    ];
  }

  return [
    `ScreenRect.x[${binding}] = renderer.domElement.clientWidth * 0.5;`,
    `ScreenRect.y[${binding}] = renderer.domElement.clientHeight * 0.86;`,
  ];
}

function indent(lines: string[], spaces: number): string[] {
  const prefix = " ".repeat(spaces);
  return lines.map((line) => `${prefix}${line}`);
}
