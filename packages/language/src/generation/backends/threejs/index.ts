import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isBooleanStateBinding,
  isBuiltinScalar,
  isCallSystem,
  isConcatStringExpr,
  isConditionalStringExpr,
  isDebugLog3DSystem,
  isDetuneSoundOption,
  isDivScalarExpr,
  isEntity,
  isEqScalarExpr,
  isFixedStringExpr,
  isGenericRefExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isIfSystem,
  isLetSystem,
  isLocalScalarRefExpr,
  isLoopSoundOption,
  isLtScalarExpr,
  isLteScalarExpr,
  isModelComponent,
  isMoveBy3DSystem,
  isMoveTo3DSystem,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOverlapExpr,
  isOrBooleanExpr,
  isPauseSoundSystem,
  isPausedSoundOption,
  isPlaySoundOnceSystem,
  isPos3DComponent,
  isProgram3D,
  isPropertyAccess,
  isResumeSoundSystem,
  isRotate3DComponent,
  isRotateBy3DSystem,
  isScalarStateBinding,
  isScale3DComponent,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
  isStringLiteralExpr,
  isStringStateBinding,
  isSubScalarExpr,
  isToggleSoundSystem,
  isTouchStart3DEvent,
  isUpdate3DEvent,
  isVec3LiteralExpr,
  isVec3RefExpr,
  isVisibleComponent,
  isVolumeSoundOption,
  type Access,
  type AssignmentValue,
  type BooleanExpr,
  type Component,
  type Entity,
  type PlaySoundOnceSystem,
  type Program,
  type Program3D,
  type ScalarExpr,
  type SetSystem,
  type SoundControllerSystem,
  type SoundOption,
  type Statement,
  type StringExpr,
  type Vec3Expr,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import type { GenerationBackend, GenerateArgs } from "@/generation/types";
import { stringify, toIdentifier } from "@/lib/helpers";
import { getAccessMemberName } from "@/services/access-members";
import { resolveStateAccess } from "@/services/state";
import { resolveCallTarget } from "@/three-d/semantics/calls";
import { resolveExprType } from "@/three-d/semantics/expression-resolution";

type Ctx = {
  entity: Entity;
  localBindings: Map<string, string>;
  stateBinding?: string;
};

export const threejsBackend: GenerationBackend = {
  kind: "threejs",
  generateProgram(program: Program, _args: GenerateArgs): string {
    if (!isProgram3D(program)) {
      throw new Error("The threejs backend only supports Program3D.");
    }

    return [
      `import { addComponent, addEntity, createWorld, defineComponent, defineQuery, hasComponent, removeEntity, Types } from "bitecs";`,
      `import { Audio, AudioListener, AudioLoader, Box3, Clock, Euler, Group, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three";`,
      `import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";`,
      generateModelManifest(program),
      generateSoundManifest(program),
      generateBootstrap(),
      generateSharedRuntime(),
      generateAssetLoading(program),
      generateEntity(program.root, createRootCtx(program.root), "root"),
      `__animate();`,
    ]
      .filter(Boolean)
      .join("\n\n");
  },
};

function generateModelManifest(program: Program3D): string {
  const entries = (program.models?.items ?? []).map(
    (model) => `${toIdentifier(model.name)}: ${stringify(model.src)}`,
  );
  return `const __modelUrls = {\n${indentBlock(entries.join(",\n"))}\n};`;
}

function generateSoundManifest(program: Program3D): string {
  const entries = (program.sounds?.items ?? []).map(
    (sound) => `${toIdentifier(sound.name)}: ${stringify(sound.src)}`,
  );
  return `const __soundUrls = {\n${indentBlock(entries.join(",\n"))}\n};`;
}

function generateBootstrap(): string {
  return [
    `const __container = document.createElement("div");`,
    `document.body.style.margin = "0";`,
    `document.body.appendChild(__container);`,
  ].join("\n");
}

function generateSharedRuntime(): string {
  return [
    `const world = createWorld();`,
    `const Transform = defineComponent();`,
    `const RuntimeFlags = defineComponent({ alive: Types.ui8, visible: Types.ui8 });`,
    `const Updatable = defineComponent();`,
    `const __runtimeQuery = defineQuery([Transform, RuntimeFlags]);`,
    `const __updatableQuery = defineQuery([Updatable, RuntimeFlags]);`,
    `const __runtimeEntities = new Map();`,
    `const __updateCallbacks = new Map();`,
    `const scene = new Scene();`,
    `const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);`,
    `camera.position.set(0, 1.5, 8);`,
    `camera.lookAt(0, 0, 0);`,
    `const audioListener = new AudioListener();`,
    `camera.add(audioListener);`,
    `const renderer = new WebGLRenderer({ antialias: true });`,
    `renderer.setSize(window.innerWidth, window.innerHeight);`,
    `renderer.setPixelRatio(window.devicePixelRatio || 1);`,
    `__container.appendChild(renderer.domElement);`,
    `window.addEventListener("resize", () => {`,
    indentBlock(
      [
        `camera.aspect = window.innerWidth / window.innerHeight;`,
        `camera.updateProjectionMatrix();`,
        `renderer.setSize(window.innerWidth, window.innerHeight);`,
      ].join("\n"),
    ),
    `});`,
    `const __clock = new Clock();`,
    `let __dt = 0;`,
    `let __time = 0;`,
    `const __raycaster = new Raycaster();`,
    `const __pointer = new Vector2();`,
    `const __gltfLoader = new GLTFLoader();`,
    `const __audioLoader = new AudioLoader();`,
    `const __modelAssets = {};`,
    `const __soundBuffers = {};`,
    `const __object3D = (entity) => __runtimeEntities.get(entity)?.object3D;`,
    `const __createRuntimeEntity = (object3D, parentEntity) => {`,
    indentBlock(
      [
        `const entity = addEntity(world);`,
        `addComponent(world, Transform, entity);`,
        `addComponent(world, RuntimeFlags, entity);`,
        `RuntimeFlags.alive[entity] = 1;`,
        `RuntimeFlags.visible[entity] = 1;`,
        `__runtimeEntities.set(entity, { object3D });`,
        `if (parentEntity !== undefined) {`,
        indentBlock(`__object3D(parentEntity).add(object3D);`),
        `} else {`,
        indentBlock(`scene.add(object3D);`),
        `}`,
        `return entity;`,
      ].join("\n"),
    ),
    `};`,
    `const __registerUpdate = (entity, callback) => {`,
    indentBlock(
      [
        `if (!hasComponent(world, Updatable, entity)) {`,
        indentBlock(`addComponent(world, Updatable, entity);`),
        `}`,
        `const callbacks = __updateCallbacks.get(entity) ?? [];`,
        `callbacks.push(callback);`,
        `__updateCallbacks.set(entity, callbacks);`,
      ].join("\n"),
    ),
    `};`,
    `const __destroyEntity = (entity) => {`,
    indentBlock(
      [
        `const object3D = __object3D(entity);`,
        `if (object3D?.parent) {`,
        indentBlock(`object3D.parent.remove(object3D);`),
        `}`,
        `RuntimeFlags.alive[entity] = 0;`,
        `__runtimeEntities.delete(entity);`,
        `__updateCallbacks.delete(entity);`,
        `removeEntity(world, entity);`,
      ].join("\n"),
    ),
    `};`,
    `const __syncRuntime = () => {`,
    indentBlock(
      [
        `for (const entity of __runtimeQuery(world)) {`,
        indentBlock(
          [
            `const object3D = __object3D(entity);`,
            `if (!object3D) continue;`,
            `object3D.visible = RuntimeFlags.visible[entity] === 1;`,
          ].join("\n"),
        ),
        `}`,
      ].join("\n"),
    ),
    `};`,
    `const __animate = () => {`,
    indentBlock(
      [
        `requestAnimationFrame(__animate);`,
        `__dt = __clock.getDelta();`,
        `__time += __dt;`,
        `for (const entity of __updatableQuery(world)) {`,
        indentBlock(
          [
            `if (RuntimeFlags.alive[entity] !== 1) continue;`,
            `for (const callback of __updateCallbacks.get(entity) ?? []) {`,
            indentBlock(`callback(__dt, __time);`),
            `}`,
          ].join("\n"),
        ),
        `}`,
        `__syncRuntime();`,
        `renderer.render(scene, camera);`,
      ].join("\n"),
    ),
    `};`,
    `const __screenToNdc = (event) => {`,
    indentBlock(
      [
        `const rect = renderer.domElement.getBoundingClientRect();`,
        `return new Vector2(`,
        indentBlock(
          [
            `((event.clientX - rect.left) / rect.width) * 2 - 1,`,
            `-((event.clientY - rect.top) / rect.height) * 2 + 1,`,
          ].join("\n"),
        ),
        `);`,
      ].join("\n"),
    ),
    `};`,
    `const __eventHitsEntity = (event, entity) => {`,
    indentBlock(
      [
        `const object3D = __object3D(entity);`,
        `if (!object3D || RuntimeFlags.visible[entity] !== 1) return false;`,
        `__pointer.copy(__screenToNdc(event));`,
        `__raycaster.setFromCamera(__pointer, camera);`,
        `const hits = __raycaster.intersectObject(object3D, true);`,
        `return hits.length > 0;`,
      ].join("\n"),
    ),
    `};`,
    `const __entitiesOverlap = (left, right) => {`,
    indentBlock(
      [
        `const leftObject = __object3D(left);`,
        `const rightObject = __object3D(right);`,
        `if (!leftObject || !rightObject || RuntimeFlags.visible[left] !== 1 || RuntimeFlags.visible[right] !== 1) return false;`,
        `const leftBox = new Box3().setFromObject(leftObject);`,
        `const rightBox = new Box3().setFromObject(rightObject);`,
        `return leftBox.intersectsBox(rightBox);`,
      ].join("\n"),
    ),
    `};`,
    `const __createSoundController = (soundName, options = {}) => {`,
    indentBlock(
      [
        `const buffer = __soundBuffers[soundName];`,
        `if (!buffer) throw new Error(\`Unknown sound: \${soundName}\`);`,
        `const audio = new Audio(audioListener);`,
        `audio.setBuffer(buffer);`,
        `audio.setLoop(options.loop === true);`,
        `audio.setVolume(Math.max(0, Math.min(1, options.volume ?? 1)));`,
        `const initialSpeed = Math.max(0.01, (options.speed ?? 1) * Math.pow(2, (options.detune ?? 0) / 1200));`,
        `audio.setPlaybackRate?.(initialSpeed);`,
        `const controller = {`,
        indentBlock(
          [
            `audio,`,
            `label: soundName,`,
            `persisted: false,`,
            `__paused: options.paused === true,`,
            `__speed: initialSpeed,`,
            `get paused() { return controller.__paused; },`,
            `set paused(value) { controller.__paused = value === true; value ? audio.pause?.() : void audio.play(); },`,
            `get volume() { return audio.getVolume?.() ?? 1; },`,
            `set volume(value) { audio.setVolume(Math.max(0, Math.min(1, value))); },`,
            `get speed() { return controller.__speed; },`,
            `set speed(value) { controller.__speed = Math.max(0.01, value); audio.setPlaybackRate?.(controller.__speed); },`,
            `time() { return audio.context?.currentTime ?? 0; },`,
            `duration() { return audio.buffer?.duration ?? 0; },`,
            `seek(seconds) { controller.__seek = Math.max(0, seconds); },`,
            `setLabel(label, persist) { controller.label = label; controller.persisted = persist === true; },`,
          ].join("\n"),
        ),
        `};`,
        `if (options.paused !== true) {`,
        indentBlock(`void audio.play();`),
        `}`,
        `return controller;`,
      ].join("\n"),
    ),
    `};`,
  ].join("\n");
}

function generateAssetLoading(program: Program3D): string {
  const lines: string[] = [];

  if ((program.models?.items.length ?? 0) > 0) {
    lines.push(`await Promise.all(Object.entries(__modelUrls).map(async ([name, url]) => {`);
    lines.push(indentBlock(`__modelAssets[name] = await __gltfLoader.loadAsync(url);`));
    lines.push(`}));`);
  }

  if ((program.sounds?.items.length ?? 0) > 0) {
    lines.push(`await Promise.all(Object.entries(__soundUrls).map(async ([name, url]) => {`);
    lines.push(indentBlock(`__soundBuffers[name] = await __audioLoader.loadAsync(url);`));
    lines.push(`}));`);
  }

  return lines.join("\n");
}

function generateEntity(entity: Entity, ctx: Ctx, binding: string, parentBinding?: string): string {
  const stateBinding = getStateBinding(entity);
  const localCtx: Ctx = {
    entity,
    localBindings: new Map(ctx.localBindings),
    stateBinding,
  };
  const lines: string[] = [];
  lines.push(
    `const ${binding} = __createRuntimeEntity(${buildEntityObject(entity)}${parentBinding ? `, ${parentBinding}` : ""});`,
  );

  if ((entity.states?.length ?? 0) > 0) {
    lines.push(generateState(entity, localCtx));
  }

  lines.push(
    ...(entity.components ?? [])
      .map((component) => generateComponent(binding, component, localCtx))
      .filter(Boolean),
  );
  lines.push(
    ...(entity.systems ?? [])
      .map((system) => generateSystem(binding, system, localCtx))
      .filter(Boolean),
  );
  lines.push(
    ...(entity.events ?? [])
      .map((event) => generateEvent(binding, event, localCtx))
      .filter(Boolean),
  );

  for (const child of entity.children ?? []) {
    lines.push(generateEntity(child, createRootCtx(child), getEntityBinding(child), binding));
  }

  return lines.filter(Boolean).join("\n");
}

function generateState(entity: Entity, ctx: Ctx): string {
  const stateBinding = ctx.stateBinding!;
  const lines = [`const ${stateBinding} = {};`];
  for (const state of entity.states ?? []) {
    if (isScalarStateBinding(state)) {
      lines.push(`${stateBinding}.${state.name} = ${buildScalarExpression(state.value, ctx)};`);
      continue;
    }
    if (isBooleanStateBinding(state)) {
      lines.push(`${stateBinding}.${state.name} = ${buildBooleanExpression(state.value, ctx)};`);
      continue;
    }
    if (isStringStateBinding(state)) {
      lines.push(`${stateBinding}.${state.name} = ${buildStringExpression(state.value, ctx)};`);
    }
  }
  return lines.join("\n");
}

function buildEntityObject(entity: Entity): string {
  const model = entity.components.find(isModelComponent);
  if (!model) {
    return `new Group()`;
  }
  return `__modelAssets[${stringify(toIdentifier(model.model.$refText))}].scene.clone()`;
}

function generateComponent(binding: string, component: Component, ctx: Ctx): string {
  if (isModelComponent(component)) {
    return "";
  }
  if (isPos3DComponent(component)) {
    return `__object3D(${binding}).position.copy(${buildVec3Expression(component.pos, ctx)});`;
  }
  if (isRotate3DComponent(component)) {
    return `__object3D(${binding}).quaternion.setFromEuler(new Euler(${buildVec3Axes(component.rotation, ctx)}));`;
  }
  if (isScale3DComponent(component)) {
    return component.scalar
      ? `__object3D(${binding}).scale.setScalar(${buildScalarExpression(component.scalar, ctx)});`
      : `__object3D(${binding}).scale.copy(${buildVec3Expression(component.vec3!, ctx)});`;
  }
  if (isVisibleComponent(component)) {
    return `__registerUpdate(${binding}, () => { RuntimeFlags.visible[${binding}] = ${buildBooleanExpression(component.visible, ctx)} ? 1 : 0; });`;
  }
  return "";
}

function generateEvent(binding: string, event: Entity["events"][number], ctx: Ctx): string {
  if (isUpdate3DEvent(event)) {
    const body = (event.callbacks ?? [])
      .map((statement) =>
        generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
      )
      .filter(Boolean)
      .join("\n");
    return `__registerUpdate(${binding}, () => {\n${indentBlock(body)}\n});`;
  }
  if (isTouchStart3DEvent(event)) {
    const body = (event.callbacks ?? [])
      .map((statement) =>
        generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
      )
      .filter(Boolean)
      .join("\n");
    return `renderer.domElement.addEventListener("pointerdown", (__event) => {\n${indentBlock(`if (!__eventHitsEntity(__event, ${binding})) return;\n${body}`)}\n});`;
  }
  return "";
}

function generateSystem(binding: string, system: Statement, ctx: Ctx): string {
  if (isDebugLog3DSystem(system)) {
    return `console.log(${system.args.map((arg) => buildStringExpression(arg, ctx)).join(", ")});`;
  }
  if (isLetSystem(system)) {
    const local = getLocalName(system.name);
    ctx.localBindings.set(system.name, local);
    return `let ${local} = ${buildScalarExpression(system.value, ctx)};`;
  }
  if (isMoveBy3DSystem(system)) {
    return `__object3D(${binding}).position.add(${buildVec3Expression(system.by, ctx)});`;
  }
  if (isMoveTo3DSystem(system)) {
    return `__object3D(${binding}).position.copy(${buildVec3Expression(system.position, ctx)});`;
  }
  if (isRotateBy3DSystem(system)) {
    return `__object3D(${binding}).rotation.x += ${buildVec3Axis(system.by, "x", ctx)};\n__object3D(${binding}).rotation.y += ${buildVec3Axis(system.by, "y", ctx)};\n__object3D(${binding}).rotation.z += ${buildVec3Axis(system.by, "z", ctx)};`;
  }
  if (isIfSystem(system)) {
    const thenBlock = (system.thenBranch ?? [])
      .map((statement) =>
        generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
      )
      .filter(Boolean)
      .join("\n");
    const elseBlock = (system.elseBranch ?? [])
      .map((statement) =>
        generateSystem(binding, statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
      )
      .filter(Boolean)
      .join("\n");
    const condition = buildBooleanExpression(system.condition, ctx);
    return elseBlock
      ? `if (${condition}) {\n${indentBlock(thenBlock)}\n} else {\n${indentBlock(elseBlock)}\n}`
      : `if (${condition}) {\n${indentBlock(thenBlock)}\n}`;
  }
  if (isSoundControllerSystem(system)) {
    return `const ${getSoundControllerBinding(system.name)} = __createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)});`;
  }
  if (isPlaySoundOnceSystem(system)) {
    return `__createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)});`;
  }
  if (isPauseSoundSystem(system)) {
    return `${getSoundControllerBinding(system.controller.$refText)}.paused = true;`;
  }
  if (isResumeSoundSystem(system)) {
    return `${getSoundControllerBinding(system.controller.$refText)}.paused = false;`;
  }
  if (isToggleSoundSystem(system)) {
    const controller = getSoundControllerBinding(system.controller.$refText);
    return `${controller}.paused = !${controller}.paused;`;
  }
  if (isSetVolumeSystem(system)) {
    return `audioListener.setMasterVolume?.(${buildScalarExpression(system.value, ctx)});`;
  }
  if (isSetSystem(system)) {
    return buildSetSystem(system, ctx);
  }
  if (isCallSystem(system)) {
    const target = resolveCallTarget(system.target);
    if (target.kind === "invalid") {
      throw new Error(target.message);
    }
    return `__destroyEntity(${target.receiverRefText});`;
  }
  return "";
}

function buildSetSystem(system: SetSystem, ctx: Ctx): string {
  if (system.target.$type === "LocalAssignmentTarget") {
    const local = ctx.localBindings.get(system.target.local.local);
    if (!local) throw new Error(`Unknown local: ${system.target.local.local}`);
    return `${local} = ${buildAssignmentValue(system.value, ctx)};`;
  }

  if (system.target.$type === "GenericRefExpr") {
    const stateResolution = resolveStateAccess(system.target.target.ref, system.target.access);
    if (stateResolution && stateResolution.kind !== "invalid") {
      const member = getAccessMemberName(system.target.access[0]);
      if (!member || !ctx.stateBinding) throw new Error("Unknown state assignment target.");
      return `${ctx.stateBinding}.${member} = ${buildAssignmentValue(system.value, ctx)};`;
    }
  }
  return "";
}

function buildAssignmentValue(value: AssignmentValue, ctx: Ctx): string {
  const kind = resolveExprType(value);
  if (kind === "boolean") return buildBooleanExpression(value as BooleanExpr, ctx);
  if (kind === "string") return buildStringExpression(value as StringExpr, ctx);
  return buildScalarExpression(value as ScalarExpr, ctx);
}

function buildSoundOptions(
  source: Pick<PlaySoundOnceSystem | SoundControllerSystem, "options">,
  ctx: Ctx,
): string {
  const options: string[] = [];
  for (const option of (source.options ?? []) as SoundOption[]) {
    if (isLoopSoundOption(option)) {
      options.push("loop: true");
      continue;
    }
    if (isPausedSoundOption(option)) {
      options.push("paused: true");
      continue;
    }
    if (isVolumeSoundOption(option)) {
      options.push(`volume: ${buildScalarExpression(option.volume, ctx)}`);
      continue;
    }
    if (isSpeedSoundOption(option)) {
      options.push(`speed: ${buildScalarExpression(option.speed, ctx)}`);
      continue;
    }
    if (isDetuneSoundOption(option)) {
      options.push(`detune: ${buildScalarExpression(option.detune, ctx)}`);
    }
  }
  return `{ ${options.join(", ")} }`;
}

function buildBooleanExpression(expr: BooleanExpr | boolean, ctx: Ctx): string {
  if (typeof expr === "boolean") return String(expr);
  if (isBooleanLiteralExpr(expr)) return String(expr.value);
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  if (isNotBooleanExpr(expr)) return `!(${buildBooleanExpression(expr.value, ctx)})`;
  if (isOrBooleanExpr(expr))
    return `${buildBooleanExpression(expr.left, ctx)} || ${buildBooleanExpression(expr.right, ctx)}`;
  if (isAndBooleanExpr(expr))
    return `${buildBooleanExpression(expr.left, ctx)} && ${buildBooleanExpression(expr.right, ctx)}`;
  if (isEqScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} === ${buildScalarExpression(expr.right, ctx)}`;
  if (isNeScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} !== ${buildScalarExpression(expr.right, ctx)}`;
  if (isGtScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} > ${buildScalarExpression(expr.right, ctx)}`;
  if (isGteScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} >= ${buildScalarExpression(expr.right, ctx)}`;
  if (isLtScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} < ${buildScalarExpression(expr.right, ctx)}`;
  if (isLteScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} <= ${buildScalarExpression(expr.right, ctx)}`;
  if (isOverlapExpr(expr))
    return `__entitiesOverlap(${expr.left.$refText}, ${expr.right.$refText})`;
  return "";
}

function buildScalarExpression(expr: ScalarExpr | number, ctx: Ctx): string {
  if (typeof expr === "number") return String(expr);
  if (isNumberLiteralExpr(expr)) return String(expr.value);
  if (isAddScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} + ${buildScalarExpression(expr.right, ctx)}`;
  if (isSubScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} - ${buildScalarExpression(expr.right, ctx)}`;
  if (isMulScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} * ${buildScalarExpression(expr.right, ctx)}`;
  if (isDivScalarExpr(expr))
    return `${buildScalarExpression(expr.left, ctx)} / ${buildScalarExpression(expr.right, ctx)}`;
  if (isLocalScalarRefExpr(expr)) return ctx.localBindings.get(expr.local) ?? "";
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  return "";
}

function buildStringExpression(expr: StringExpr | string, ctx: Ctx): string {
  if (typeof expr === "string") return stringify(expr);
  if (isStringLiteralExpr(expr)) return stringify(expr.value);
  if (isConcatStringExpr(expr))
    return expr.parts.map((part) => buildStringExpression(part, ctx)).join(" + ");
  if (isFixedStringExpr(expr))
    return `${buildScalarExpression(expr.value, ctx)}.toFixed(${expr.digits})`;
  if (isConditionalStringExpr(expr)) {
    return `${buildBooleanExpression(expr.condition, ctx)} ? ${buildStringExpression(expr.thenValue, ctx)} : ${buildStringExpression(expr.elseValue, ctx)}`;
  }
  if (isGenericRefExpr(expr)) return buildGenericRef(expr.target.ref, expr.access, ctx);
  return "";
}

function buildVec3Expression(expr: Vec3Expr, ctx: Ctx): string {
  if (isVec3LiteralExpr(expr)) {
    return `new Vector3(${buildScalarExpression(expr.x, ctx)}, ${buildScalarExpression(expr.y, ctx)}, ${buildScalarExpression(expr.z, ctx)})`;
  }
  if (isVec3RefExpr(expr)) {
    return buildGenericRef(expr.target.ref, expr.access, ctx);
  }
  return `new Vector3()`;
}

function buildVec3Axes(expr: Vec3Expr, ctx: Ctx): string {
  return `${buildVec3Axis(expr, "x", ctx)}, ${buildVec3Axis(expr, "y", ctx)}, ${buildVec3Axis(expr, "z", ctx)}`;
}

function buildVec3Axis(expr: Vec3Expr, axis: "x" | "y" | "z", ctx: Ctx): string {
  if (isVec3LiteralExpr(expr)) {
    return buildScalarExpression(expr[axis], ctx);
  }
  if (isVec3RefExpr(expr)) {
    const access =
      expr.access.length === 0
        ? []
        : [...expr.access, { $type: "PropertyAccess", member: { $refText: axis } } as Access];
    return buildGenericRef(expr.target.ref, access, ctx);
  }
  return "0";
}

function buildGenericRef(target: unknown, access: readonly Access[], ctx: Ctx): string {
  if (isBuiltinScalar(target)) {
    switch (target.name) {
      case "dt":
        return "__dt";
      case "time":
        return "__time";
      default:
        return "";
    }
  }
  if (isEntity(target)) {
    return buildEntityAccess(getEntityBinding(target), access);
  }
  if (
    target &&
    typeof target === "object" &&
    "name" in target &&
    typeof (target as { name?: string }).name === "string" &&
    access.length > 0
  ) {
    const [first] = access;
    const member = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
    if (member) {
      return `${getSoundControllerBinding((target as { name: string }).name)}.${member}${member === "time" || member === "duration" ? "()" : ""}`;
    }
  }
  const stateResolution = resolveStateAccess(target, access);
  if (stateResolution && stateResolution.kind !== "invalid") {
    const member = getAccessMemberName(access[0]);
    return member && ctx.stateBinding ? `${ctx.stateBinding}.${member}` : "";
  }
  return "";
}

function buildEntityAccess(binding: string, access: readonly Access[]): string {
  const [first, second] = access;
  const firstMember = first && isPropertyAccess(first) ? getAccessMemberName(first) : undefined;
  const secondMember = second && isPropertyAccess(second) ? getAccessMemberName(second) : undefined;
  switch (firstMember) {
    case "pos":
      return secondMember
        ? `__object3D(${binding}).position.${secondMember}`
        : `__object3D(${binding}).position.clone()`;
    case "rotate":
      return secondMember
        ? `__object3D(${binding}).rotation.${secondMember}`
        : `new Vector3(__object3D(${binding}).rotation.x, __object3D(${binding}).rotation.y, __object3D(${binding}).rotation.z)`;
    case "scale":
      return secondMember
        ? `__object3D(${binding}).scale.${secondMember}`
        : `__object3D(${binding}).scale.clone()`;
    default:
      return "";
  }
}

function createRootCtx(entity: Entity): Ctx {
  return {
    entity,
    localBindings: new Map(),
    stateBinding: getStateBinding(entity),
  };
}

function getEntityBinding(entity: Entity): string {
  return entity.name ?? "root";
}

function getStateBinding(entity: Entity): string {
  return `${getEntityBinding(entity)}_state`;
}

function getLocalName(name: string): string {
  return `local_${name}`;
}

function getSoundControllerBinding(name: string | undefined): string {
  return `soundController_${name ?? "unnamed"}`;
}
