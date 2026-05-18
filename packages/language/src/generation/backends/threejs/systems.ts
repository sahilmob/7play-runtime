import {
  isAddScalarExpr,
  isBuiltinScalar,
  isDivScalarExpr,
  isGenericRefExpr,
  isStringStateBinding,
  isMulScalarExpr,
  isNumberLiteralExpr,
  isSubScalarExpr,
  isVec3LiteralExpr,
  type Entity,
  type ScalarExpr,
  type Statement,
  type Vec3Expr,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { lower3DEntity } from "@/three-d/lowering/analysis";
import type { Lowered3DStatement } from "@/three-d/lowering/types";
import {
  buildAssignmentValue,
  buildBooleanExpression,
  buildScalarExpression,
  buildStringExpression,
  buildVec3Axis,
} from "./expressions";
import { buildSoundOptions } from "./sounds";
import {
  getEntityBinding,
  getLocalName,
  getSoundControllerBinding,
  getStateBinding,
  type ThreeJsGenerationCtx,
} from "./shared";
import {
  resolveCanonicalNumericStateStorage,
  resolveCanonicalNumericStateStorageByName,
} from "./state";
import { stringify } from "@/lib/helpers";
import {
  buildRenderOverrideInitBody,
  buildRenderOverrideUpdateBody,
  ensureRenderTemplateDeclaration,
} from "./render-templates";

export function generateDeclarationSystems(
  binding: string,
  _systems: Statement[] | undefined,
  ctx: ThreeJsGenerationCtx,
): string[] {
  const loweredEntity = ctx.loweredEntity ?? lower3DEntity(ctx.entity);
  return generateSystemList(binding, loweredEntity.declarationSystems, ctx);
}

export function generateExecutableSystems(
  binding: string,
  _systems: Statement[] | undefined,
  ctx: ThreeJsGenerationCtx,
  options?: {
    excludeQueryManagedMotion?: boolean;
    excludeQueryManagedTransfer?: boolean;
  },
): string[] {
  const loweredEntity = ctx.loweredEntity ?? lower3DEntity(ctx.entity);
  return generateSystemList(binding, loweredEntity.executionSystems, ctx, options);
}

export function isQueryManagedTransferStatement(
  system: Lowered3DStatement,
): system is Extract<Lowered3DStatement, { kind: "whileOverlapping" }> {
  return system.kind === "whileOverlapping";
}

export function isQueryManagedMotionStatement(
  system: Lowered3DStatement,
): system is Extract<Lowered3DStatement, { kind: "moveBy" | "rotateBy" }> {
  return (
    (system.kind === "moveBy" || system.kind === "rotateBy") &&
    classifyMotionExpression(system.by) !== undefined
  );
}

export function generateSystem(
  binding: string,
  system: Lowered3DStatement,
  ctx: ThreeJsGenerationCtx,
): string {
  switch (system.kind) {
    case "assignLocal": {
      const local = ctx.localBindings.get(system.local);
      if (!local) throw new Error(`Unknown local: ${system.local}`);
      return `${local} = ${buildAssignmentValue(system.value, ctx)};`;
    }
    case "assignStateMember": {
      const value = buildAssignmentValue(system.value, ctx);
      if (isTargetStringStateBinding(system.entity, system.member, ctx)) {
        return `${getTargetStringStateStore(system.entity, system.member, ctx)}[${getTargetStateIndex(system.entity, binding)}] = __internRuntimeString(world, ${value});`;
      }
      return `${getTargetStateStore(system.entity, system.member, ctx)}[${getTargetStateIndex(system.entity, binding)}] = ${value};`;
    }
    case "callEntity":
      return `__destroyEntity(${system.entity});`;
    case "debugLog":
      return `console.log(${system.args.map((arg) => buildStringExpression(arg, ctx)).join(", ")});`;
    case "declareLocal": {
      const local = getLocalName(system.local);
      ctx.localBindings.set(system.local, local);
      return `let ${local} = ${buildScalarExpression(system.value, ctx)};`;
    }
    case "if": {
      const thenBlock = generateSystemList(binding, system.thenBranch, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      }).join("\n");
      const elseBlock = generateSystemList(binding, system.elseBranch, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      }).join("\n");
      const condition = buildBooleanExpression(system.condition, ctx);
      return elseBlock
        ? `if (${condition}) {\n${indentBlock(thenBlock)}\n} else {\n${indentBlock(elseBlock)}\n}`
        : `if (${condition}) {\n${indentBlock(thenBlock)}\n}`;
    }
    case "repeat": {
      const loopBinding = getLocalName(system.local);
      const limitBinding = `${loopBinding}_count`;
      const loopLocals = new Map(ctx.localBindings);
      loopLocals.set(system.local, loopBinding);
      const body = generateSystemList(binding, system.body, {
        ...ctx,
        localBindings: loopLocals,
        repeatLocalBindings: [...(ctx.repeatLocalBindings ?? []), loopBinding],
      }).join("\n");
      const count = buildScalarExpression(system.count, ctx);
      return `for (let ${loopBinding} = 0, ${limitBinding} = Math.max(0, Math.floor(${count})); ${loopBinding} < ${limitBinding}; ${loopBinding} += 1) {\n${indentBlock(body)}\n}`;
    }
    case "repeatEachVec3": {
      const itemBinding = getLocalName(system.itemLocal);
      const loopBinding = getLocalName(system.indexLocal ?? `${system.itemLocal}_index`);
      const itemsBinding = `${itemBinding}_items`;
      const loopLocals = new Map(ctx.localBindings);
      loopLocals.set(system.itemLocal, itemBinding);
      if (system.indexLocal) {
        loopLocals.set(system.indexLocal, loopBinding);
      }
      const body = generateSystemList(binding, system.body, {
        ...ctx,
        localBindings: loopLocals,
        repeatLocalBindings: [...(ctx.repeatLocalBindings ?? []), loopBinding],
      }).join("\n");
      return `for (let ${loopBinding} = 0, ${itemsBinding} = ${buildVec3ListLiteral(system.items)}; ${loopBinding} < ${itemsBinding}.length; ${loopBinding} += 1) {\n${indentBlock(`const ${itemBinding} = ${itemsBinding}[${loopBinding}];\n${body}`)}\n}`;
    }
    case "moveBy":
      return `Position.x[${binding}] += ${buildVec3Axis(system.by, "x", ctx)};\nPosition.y[${binding}] += ${buildVec3Axis(system.by, "y", ctx)};\nPosition.z[${binding}] += ${buildVec3Axis(system.by, "z", ctx)};`;
    case "moveTo":
      return `Position.x[${binding}] = ${buildVec3Axis(system.position, "x", ctx)};\nPosition.y[${binding}] = ${buildVec3Axis(system.position, "y", ctx)};\nPosition.z[${binding}] = ${buildVec3Axis(system.position, "z", ctx)};`;
    case "createSoundController":
      return `const ${getSoundControllerBinding(system.name)} = __createSoundController(${stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "playSoundOnce":
      return `__createSoundController(${stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "renderTemplateInstance": {
      const renderStatementId = ctx.currentRenderStatementId?.value ?? 0;
      if (ctx.currentRenderStatementId) {
        ctx.currentRenderStatementId.value += 1;
      }
      if (!ctx.generationState) {
        throw new Error("Render-template instance generation requires generation state.");
      }
      const { functionName, templateKey } = ensureRenderTemplateDeclaration(
        system.targetKind,
        system.targetName,
        ctx,
        ctx.generationState,
      );
      const renderKey = buildRenderStatementKey(renderStatementId, ctx);
      const initBody = buildRenderOverrideInitBody(system.overrides, ctx);
      const updateBody = buildRenderOverrideUpdateBody(system.overrides, ctx);
      const createEntity = initBody
        ? `() => {\n${indentBlock(`const __renderEntity = ${functionName}(${binding});\n${initBody}\nreturn __renderEntity;`)}\n}`
        : `() => ${functionName}(${binding})`;
      const updateEntity = updateBody
        ? `(__renderEntity) => {\n${indentBlock(updateBody)}\n}`
        : `undefined`;
      return `__reconcileRepeatedEntity(${binding}, ${renderKey}, ${stringify(templateKey)}, ${createEntity}, ${updateEntity});`;
    }
    case "spawnTemplateInstance": {
      if (!ctx.generationState) {
        throw new Error("Spawn-template instance generation requires generation state.");
      }
      const { functionName, templateKey } = ensureRenderTemplateDeclaration(
        system.targetKind,
        system.targetName,
        ctx,
        ctx.generationState,
      );
      const createEntity = `() => {\n${indentBlock(`const __spawnEntity = ${functionName}(${binding});\n${buildSpawnLayoutLines(system, ctx)}\nreturn __spawnEntity;`)}\n}`;
      return `__reconcileOwnedEntity(${binding}, ${buildSpawnKey(system)}, ${stringify(templateKey)}, ${createEntity});`;
    }
    case "rotateBy":
      return `Rotation.x[${binding}] += ${buildVec3Axis(system.by, "x", ctx)};\nRotation.y[${binding}] += ${buildVec3Axis(system.by, "y", ctx)};\nRotation.z[${binding}] += ${buildVec3Axis(system.by, "z", ctx)};`;
    case "setMasterVolume":
      return `audioListener.setMasterVolume?.(${buildScalarExpression(system.value, ctx)});`;
    case "setSoundPaused":
      return `${getSoundControllerBinding(system.controller)}.paused = ${String(system.paused)};`;
    case "toggleSoundPaused": {
      const controller = getSoundControllerBinding(system.controller);
      return `${controller}.paused = !${controller}.paused;`;
    }
    case "whileOverlapping":
      return "";
  }
}

function buildSpawnLayoutLines(
  system: Extract<Lowered3DStatement, { kind: "spawnTemplateInstance" }>,
  ctx: ThreeJsGenerationCtx,
): string {
  switch (system.layout.mode) {
    case "at":
      return [
        `Position.x[__spawnEntity] += ${buildVec3Axis(system.layout.position, "x", ctx)};`,
        `Position.y[__spawnEntity] += ${buildVec3Axis(system.layout.position, "y", ctx)};`,
        `Position.z[__spawnEntity] += ${buildVec3Axis(system.layout.position, "z", ctx)};`,
      ].join("\n");
    case "ring":
      return [
        `Position.x[__spawnEntity] += (${buildVec3Axis(system.layout.center, "x", ctx)}) + Math.cos(((${buildScalarExpression(system.layout.angle, ctx)}) * Math.PI) / 180) * (${buildScalarExpression(system.layout.radius, ctx)});`,
        `Position.y[__spawnEntity] += (${buildVec3Axis(system.layout.center, "y", ctx)});`,
        `Position.z[__spawnEntity] += (${buildVec3Axis(system.layout.center, "z", ctx)}) + Math.sin(((${buildScalarExpression(system.layout.angle, ctx)}) * Math.PI) / 180) * (${buildScalarExpression(system.layout.radius, ctx)});`,
      ].join("\n");
    case "grid": {
      const stepX = buildVec3Axis(system.layout.step, "x", ctx);
      const stepY = buildVec3Axis(system.layout.step, "y", ctx);
      const stepZ = buildVec3Axis(system.layout.step, "z", ctx);
      const col = buildScalarExpression(system.layout.col, ctx);
      const row = buildScalarExpression(system.layout.row, ctx);
      return [
        `Position.x[__spawnEntity] += (${buildVec3Axis(system.layout.origin, "x", ctx)}) + ${col} * ((${stepX}) !== 0 ? (${stepX}) : (${stepZ}));`,
        `Position.y[__spawnEntity] += (${buildVec3Axis(system.layout.origin, "y", ctx)}) + ${row} * (${stepY});`,
        `Position.z[__spawnEntity] += (${buildVec3Axis(system.layout.origin, "z", ctx)}) + ${row} * ((${stepZ}) !== 0 ? (${stepZ}) : (${stepX}));`,
      ].join("\n");
    }
  }
}

function buildSpawnKey(
  system: Extract<Lowered3DStatement, { kind: "spawnTemplateInstance" }>,
): string {
  if (system.keyParts.length === 1) {
    return stringify(system.keyParts[0] as string);
  }
  return `[${system.keyParts
    .map((part) =>
      typeof part === "string" ? stringify(part) : `String(${getLocalName(part.local)})`,
    )
    .join(", ")}].join(":")`;
}

function getTargetStateBinding(entityName: string | undefined, ctx: ThreeJsGenerationCtx): string {
  if (!entityName) {
    if (!ctx.currentStateBinding) {
      throw new Error("State binding is not available in the current generation context.");
    }
    return ctx.currentStateBinding;
  }
  return getStateBinding({ $type: "Entity", name: entityName } as never);
}

function getTargetStateStringsBinding(
  entityName: string | undefined,
  ctx: ThreeJsGenerationCtx,
): string {
  if (!entityName) {
    if (!ctx.currentStateStringsBinding) {
      throw new Error("String state binding is not available in the current generation context.");
    }
    return ctx.currentStateStringsBinding;
  }
  return `${getEntityBinding({ $type: "Entity", name: entityName } as never)}_state_strings`;
}

function getTargetStateStore(
  entityName: string | undefined,
  member: string,
  ctx: ThreeJsGenerationCtx,
): string {
  if (!entityName) {
    return (
      resolveCanonicalNumericStateStorage(ctx.entity, member, ctx)?.store ??
      `${getTargetStateBinding(undefined, ctx)}.${member}`
    );
  }

  return (
    resolveCanonicalNumericStateStorageByName(entityName, member, ctx)?.store ??
    `${getTargetStateBinding(entityName, ctx)}.${member}`
  );
}

function getTargetStringStateStore(
  entityName: string | undefined,
  member: string,
  ctx: ThreeJsGenerationCtx,
): string {
  return `${getTargetStateStringsBinding(entityName, ctx)}.${member}`;
}

function isTargetStringStateBinding(
  entityName: string | undefined,
  member: string,
  ctx: ThreeJsGenerationCtx,
): boolean {
  const entity = entityName
    ? ctx.loweredProgram?.namedEntities.find((candidate) => candidate.name === entityName)
    : ctx.entity;
  return hasStringStateBinding(entity, member);
}

function hasStringStateBinding(entity: Entity | undefined, member: string): boolean {
  return (entity?.states ?? []).some(
    (state) => isStringStateBinding(state) && state.name === member,
  );
}

function getTargetStateIndex(entityName: string | undefined, currentBinding: string): string {
  if (!entityName) {
    return currentBinding;
  }
  return getEntityBinding({ $type: "Entity", name: entityName } as never);
}

function generateSystemList(
  binding: string,
  systems: readonly Lowered3DStatement[] | undefined,
  ctx: ThreeJsGenerationCtx,
  options?: {
    excludeQueryManagedTransfer?: boolean;
    excludeQueryManagedMotion?: boolean;
  },
): string[] {
  const lines: string[] = [];
  for (const system of systems ?? []) {
    if (options?.excludeQueryManagedTransfer && isQueryManagedTransferStatement(system)) {
      continue;
    }
    if (options?.excludeQueryManagedMotion && isQueryManagedMotionStatement(system)) {
      continue;
    }
    const generated = generateSystem(binding, system, ctx);
    if (generated) {
      lines.push(generated);
    }
  }
  return lines;
}

export function classifyMotionExpression(expr: Vec3Expr): "delta" | "perFrame" | undefined {
  if (!isVec3LiteralExpr(expr)) {
    return undefined;
  }

  const kinds = [expr.x, expr.y, expr.z]
    .map(classifyMotionScalarExpression)
    .filter((kind): kind is "delta" | "perFrame" | "zero" => kind !== undefined);

  if (kinds.length === 0) {
    return "perFrame";
  }
  if (kinds.every((kind) => kind === "perFrame" || kind === "zero")) {
    return "perFrame";
  }
  if (kinds.every((kind) => kind === "delta" || kind === "zero")) {
    return "delta";
  }
  return undefined;
}

function isStaticScalarExpression(expr: ScalarExpr): boolean {
  return classifyMotionScalarExpression(expr) === "perFrame";
}

function classifyMotionScalarExpression(
  expr: ScalarExpr,
): "delta" | "perFrame" | "zero" | undefined {
  if (isNumberLiteralExpr(expr)) {
    return expr.value === 0 ? "zero" : "perFrame";
  }
  if (isBuiltinScalar(expr)) {
    return isBuiltinScalarNamed(expr, "dt") ? "delta" : undefined;
  }
  if (isGenericRefExpr(expr)) {
    return undefined;
  }
  if (isMulScalarExpr(expr)) {
    const leftIsDt = isBuiltinScalarNamed(expr.left, "dt");
    const rightIsDt = isBuiltinScalarNamed(expr.right, "dt");
    if (leftIsDt && isStaticScalarExpression(expr.right)) {
      return "delta";
    }
    if (rightIsDt && isStaticScalarExpression(expr.left)) {
      return "delta";
    }
  }
  if (
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr)
  ) {
    return isStaticScalarExpression(expr.left) && isStaticScalarExpression(expr.right)
      ? "perFrame"
      : undefined;
  }
  return undefined;
}

function isBuiltinScalarNamed(expr: ScalarExpr, name: string): boolean {
  return isBuiltinScalar(expr) && (expr as { name?: string }).name === name;
}

function buildRenderStatementKey(renderStatementId: number, ctx: ThreeJsGenerationCtx): string {
  const parts = [
    stringify(`__render:render_${renderStatementId}`),
    ...(ctx.repeatLocalBindings?.map((binding) => `String(${binding})`) ?? []),
  ];
  if (parts.length === 1) {
    return parts[0];
  }
  return `[${parts.join(", ")}].join(":")`;
}

export function hasRepeatedRenderStatements(
  systems: readonly Lowered3DStatement[] | undefined,
): boolean {
  for (const system of systems ?? []) {
    if (system.kind === "renderTemplateInstance") {
      return true;
    }
    if (system.kind === "if") {
      if (
        hasRepeatedRenderStatements(system.thenBranch) ||
        hasRepeatedRenderStatements(system.elseBranch)
      ) {
        return true;
      }
      continue;
    }
    if (
      (system.kind === "repeat" || system.kind === "repeatEachVec3") &&
      hasRepeatedRenderStatements(system.body)
    ) {
      return true;
    }
  }
  return false;
}

function buildVec3ListLiteral(items: readonly Vec3Expr[]): string {
  if (items.length === 0) {
    return `[]`;
  }
  return `[${items
    .map((item) => {
      if (!isVec3LiteralExpr(item)) {
        throw new Error("repeat each currently only supports static vec3 literal lists.");
      }
      const x = buildStaticScalar(item.x);
      const y = buildStaticScalar(item.y);
      const z = buildStaticScalar(item.z);
      return `{ x: ${x}, y: ${y}, z: ${z} }`;
    })
    .join(", ")}]`;
}

function buildStaticScalar(expr: ScalarExpr): string {
  if (isNumberLiteralExpr(expr)) {
    return String(expr.value);
  }
  if (isAddScalarExpr(expr)) {
    return `(${buildStaticScalar(expr.left)} + ${buildStaticScalar(expr.right)})`;
  }
  if (isSubScalarExpr(expr)) {
    return `(${buildStaticScalar(expr.left)} - ${buildStaticScalar(expr.right)})`;
  }
  if (isMulScalarExpr(expr)) {
    return `(${buildStaticScalar(expr.left)} * ${buildStaticScalar(expr.right)})`;
  }
  if (isDivScalarExpr(expr)) {
    return `(${buildStaticScalar(expr.left)} / ${buildStaticScalar(expr.right)})`;
  }
  throw new Error("repeat each vec3 lists currently require static scalar coordinates.");
}
