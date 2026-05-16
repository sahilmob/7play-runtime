import type { Statement } from "@/generated/ast";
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
    excludeQueryManagedProgression?: boolean;
    excludeQueryManagedTransfer?: boolean;
  },
): string[] {
  const loweredEntity = ctx.loweredEntity ?? lower3DEntity(ctx.entity);
  return generateSystemList(binding, loweredEntity.executionSystems, ctx, options);
}

export function isQueryManagedProgressionStatement(
  system: Lowered3DStatement,
): system is Extract<
  Lowered3DStatement,
  { kind: "completeBuild" | "revealOnComplete" | "unlockOnComplete" }
> {
  return (
    system.kind === "completeBuild" ||
    system.kind === "revealOnComplete" ||
    system.kind === "unlockOnComplete"
  );
}

export function isQueryManagedTransferStatement(
  system: Lowered3DStatement,
): system is Extract<Lowered3DStatement, { kind: "collectInto" | "depositInto" }> {
  return system.kind === "collectInto" || system.kind === "depositInto";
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
    case "assignStateMember":
      return `${getTargetStateBinding(system.entity, ctx)}.${system.member}[${getTargetStateIndex(system.entity, binding)}] = ${buildAssignmentValue(system.value, ctx)};`;
    case "callEntity":
      return `__destroyEntity(${system.entity});`;
    case "collectInto": {
      return `__CollectSource.queued[${binding}] = 1;`;
    }
    case "completeBuild": {
      const buildState = getTargetStateBinding(undefined, ctx);
      return `if (!${buildState}.${system.completeBinding}[${binding}] && ${buildState}.${system.progressBinding}[${binding}] >= ${buildState}.${system.goalBinding}[${binding}]) {
  ${buildState}.${system.completeBinding}[${binding}] = true;
}`;
    }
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
    case "moveBy":
      return `Position.x[${binding}] += ${buildVec3Axis(system.by, "x", ctx)};\nPosition.y[${binding}] += ${buildVec3Axis(system.by, "y", ctx)};\nPosition.z[${binding}] += ${buildVec3Axis(system.by, "z", ctx)};`;
    case "moveTo":
      return `Position.x[${binding}] = ${buildVec3Axis(system.position, "x", ctx)};\nPosition.y[${binding}] = ${buildVec3Axis(system.position, "y", ctx)};\nPosition.z[${binding}] = ${buildVec3Axis(system.position, "z", ctx)};`;
    case "createSoundController":
      return `const ${getSoundControllerBinding(system.name)} = __createSoundController(${JSON.stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "playSoundOnce":
      return `__createSoundController(${JSON.stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "revealOnComplete": {
      const buildState = getTargetStateBinding(undefined, ctx);
      const targetEntity = getTargetStateIndex(system.target, binding);
      return `RuntimeFlags.visible[${targetEntity}] = ${buildState}.${system.completeBinding}[${binding}] ? 1 : 0;`;
    }
    case "depositInto": {
      return `__DepositBuild.queued[${binding}] = 1;`;
    }
    case "rotateBy":
      return `Rotation.x[${binding}] += ${buildVec3Axis(system.by, "x", ctx)};\nRotation.y[${binding}] += ${buildVec3Axis(system.by, "y", ctx)};\nRotation.z[${binding}] += ${buildVec3Axis(system.by, "z", ctx)};`;
    case "setMasterVolume":
      return `audioListener.setMasterVolume?.(${buildScalarExpression(system.value, ctx)});`;
    case "setSoundPaused":
      return `${getSoundControllerBinding(system.controller)}.paused = ${String(system.paused)};`;
    case "unlockOnComplete": {
      const buildState = getTargetStateBinding(undefined, ctx);
      const targetState = getTargetStateBinding(system.target, ctx);
      const targetEntity = getTargetStateIndex(system.target, binding);
      return `if (${buildState}.${system.completeBinding}[${binding}]) {
  ${targetState}.${system.targetBinding}[${targetEntity}] = true;
}`;
    }
    case "toggleSoundPaused": {
      const controller = getSoundControllerBinding(system.controller);
      return `${controller}.paused = !${controller}.paused;`;
    }
  }
}

function getTargetStateBinding(entityName: string | undefined, ctx: ThreeJsGenerationCtx): string {
  if (!entityName) {
    if (!ctx.stateBinding) {
      throw new Error("State binding is not available in the current generation context.");
    }
    return ctx.stateBinding;
  }
  return getStateBinding({ $type: "Entity", name: entityName } as never);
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
    excludeQueryManagedProgression?: boolean;
    excludeQueryManagedTransfer?: boolean;
  },
): string[] {
  const lines: string[] = [];
  for (const system of systems ?? []) {
    if (options?.excludeQueryManagedProgression && isQueryManagedProgressionStatement(system)) {
      continue;
    }
    if (options?.excludeQueryManagedTransfer && isQueryManagedTransferStatement(system)) {
      continue;
    }
    const generated = generateSystem(binding, system, ctx);
    if (generated) {
      lines.push(generated);
    }
  }
  return lines;
}
