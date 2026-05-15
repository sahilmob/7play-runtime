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
  buildVec3Expression,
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
): string[] {
  const loweredEntity = ctx.loweredEntity ?? lower3DEntity(ctx.entity);
  return generateSystemList(binding, loweredEntity.executionSystems, ctx);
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
      const workerEntity = getEntityBinding({ $type: "Entity", name: system.worker } as never);
      const workerState = getStateBinding({ $type: "Entity", name: system.worker } as never);
      const sourceState = getTargetStateBinding(undefined, ctx);
      const collectVar = `__collectAmount_${binding}_${workerEntity}`;
      return `{
  const ${collectVar} = ${sourceState}.${system.stockBinding}[${binding}] > 0 && ${workerState}.${system.carriedBinding}[${workerEntity}] < ${workerState}.${system.capacityBinding}[${workerEntity}] ? 1 : 0;
  if (${collectVar} > 0) {
    ${sourceState}.${system.stockBinding}[${binding}] -= ${collectVar};
    ${workerState}.${system.carriedBinding}[${workerEntity}] += ${collectVar};
  }
}`;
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
      return `__object3D(${binding}).position.add(${buildVec3Expression(system.by, ctx)});`;
    case "moveTo":
      return `__object3D(${binding}).position.copy(${buildVec3Expression(system.position, ctx)});`;
    case "createSoundController":
      return `const ${getSoundControllerBinding(system.name)} = __createSoundController(${JSON.stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "playSoundOnce":
      return `__createSoundController(${JSON.stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)});`;
    case "depositInto": {
      const workerEntity = getEntityBinding({ $type: "Entity", name: system.worker } as never);
      const workerState = getStateBinding({ $type: "Entity", name: system.worker } as never);
      const buildState = getTargetStateBinding(undefined, ctx);
      const remainingVar = `__remaining_${binding}_${workerEntity}`;
      const transferVar = `__transfer_${binding}_${workerEntity}`;
      return `{
  const ${remainingVar} = ${buildState}.${system.goalBinding}[${binding}] - ${buildState}.${system.progressBinding}[${binding}];
  const ${transferVar} = Math.min(${workerState}.${system.carriedBinding}[${workerEntity}], Math.max(${remainingVar}, 0));
  if (${transferVar} > 0) {
    ${buildState}.${system.progressBinding}[${binding}] += ${transferVar};
    ${workerState}.${system.carriedBinding}[${workerEntity}] -= ${transferVar};
  }
}`;
    }
    case "rotateBy":
      return `__object3D(${binding}).rotation.x += ${buildVec3Axis(system.by, "x", ctx)};\n__object3D(${binding}).rotation.y += ${buildVec3Axis(system.by, "y", ctx)};\n__object3D(${binding}).rotation.z += ${buildVec3Axis(system.by, "z", ctx)};`;
    case "setMasterVolume":
      return `audioListener.setMasterVolume?.(${buildScalarExpression(system.value, ctx)});`;
    case "setSoundPaused":
      return `${getSoundControllerBinding(system.controller)}.paused = ${String(system.paused)};`;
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
): string[] {
  const lines: string[] = [];
  for (const system of systems ?? []) {
    const generated = generateSystem(binding, system, ctx);
    if (generated) {
      lines.push(generated);
    }
  }
  return lines;
}
