import {
  isCallSystem,
  isDebugLog3DSystem,
  isIfSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isMoveBy3DSystem,
  isMoveTo3DSystem,
  isPauseSoundSystem,
  isPlaySoundOnceSystem,
  isResumeSoundSystem,
  isRotateBy3DSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isToggleSoundSystem,
  type AssignmentValue,
  type BooleanExpr,
  type ScalarExpr,
  type Statement,
  type StringExpr,
} from "@/generated/ast";
import {
  buildBooleanExpression,
  buildScalarExpression,
  buildStringExpression,
  buildVec3Expression,
} from "@/generation/backends/playcanvas/expressions";
import {
  type PlayCanvasGenerationCtx,
  getEntityBinding,
  getStateBinding,
} from "@/generation/backends/playcanvas/shared";
import { buildSoundOptions } from "@/generation/backends/playcanvas/sounds";
import { getLocalVarName, getSoundControllerVarName, stringify } from "@/lib/helpers";
import { getAccessMemberName } from "@/services/access-members";
import { resolveStateAccess } from "@/services/state";
import { getInvalidCallSystemMessage, resolveCallTarget } from "@/three-d/semantics/calls";
import { resolveExprType } from "@/three-d/semantics/expression-resolution";
import { indentBlock } from "@/generation/utils";

export function generateSystemBlock(
  systems: readonly Statement[] | undefined,
  ctx: PlayCanvasGenerationCtx,
): string {
  return (systems ?? [])
    .map((system) => generateSystem(system, ctx))
    .filter(Boolean)
    .join(";\n");
}

export function generateSystem(system: Statement, ctx: PlayCanvasGenerationCtx): string {
  const entityBinding = getEntityBinding(ctx.entity);

  if (isDebugLog3DSystem(system)) {
    return `console.log(${system.args.map((arg) => buildStringExpression(arg, ctx)).join(", ")})`;
  }

  if (isCallSystem(system)) {
    const invalidCall = getInvalidCallSystemMessage(system);
    if (invalidCall) {
      throw new Error(invalidCall);
    }

    return buildCallTarget(system.target);
  }

  if (isIfSystem(system)) {
    const thenBlock = generateSystemBlock(system.thenBranch, {
      ...ctx,
      localBindings: new Map(ctx.localBindings),
    });
    const elseBlock = generateSystemBlock(system.elseBranch, {
      ...ctx,
      localBindings: new Map(ctx.localBindings),
    });
    const condition = buildBooleanExpression(system.condition, ctx);

    return elseBlock
      ? `if (${condition}) {\n${indentBlock(thenBlock)}\n} else {\n${indentBlock(elseBlock)}\n}`
      : `if (${condition}) {\n${indentBlock(thenBlock)}\n}`;
  }

  if (isLetSystem(system)) {
    const binding = getLocalVarName(system.name);
    ctx.localBindings.set(system.name, binding);
    return `let ${binding} = ${buildScalarExpression(system.value, ctx)}`;
  }

  if (isMoveBy3DSystem(system)) {
    return `${entityBinding}.setLocalPosition(__addVec3(${entityBinding}.getLocalPosition(), ${buildVec3Expression(system.by, ctx)}))`;
  }

  if (isMoveTo3DSystem(system)) {
    return `${entityBinding}.setLocalPosition(${buildVec3Expression(system.position, ctx)})`;
  }

  if (isPauseSoundSystem(system)) {
    ctx.helperRegistry.add("sound-runtime");
    return `${buildSoundControllerBinding(system.controller.$refText)}.paused = true`;
  }

  if (isPlaySoundOnceSystem(system)) {
    ctx.helperRegistry.add("sound-runtime");
    return `__createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)})`;
  }

  if (isRotateBy3DSystem(system)) {
    return `${entityBinding}.setLocalEulerAngles(__addVec3(${entityBinding}.getLocalEulerAngles(), ${buildVec3Expression(system.by, ctx)}))`;
  }

  if (isResumeSoundSystem(system)) {
    ctx.helperRegistry.add("sound-runtime");
    return `${buildSoundControllerBinding(system.controller.$refText)}.paused = false`;
  }

  if (isSetSystem(system) && isLocalAssignmentTarget(system.target)) {
    const binding = ctx.localBindings.get(system.target.local.local);
    if (!binding) {
      throw new Error(`Unknown local binding: ${system.target.local.local}`);
    }
    if (resolveExprType(system.value) !== "scalar") {
      throw new Error("3D local assignments only support scalar values.");
    }
    return `${binding} = ${buildScalarExpression(system.value as ScalarExpr, ctx)}`;
  }

  if (isSetSystem(system) && !isLocalAssignmentTarget(system.target)) {
    const stateResolution = resolveStateAccess(system.target.target.ref, system.target.access);
    if (stateResolution && stateResolution.kind !== "invalid") {
      const member = getAccessMemberName(system.target.access[0]);
      if (!member) {
        throw new Error("Unknown state binding member.");
      }
      return `${getStateBinding(ctx.entity)}.${member} = ${buildAssignmentValue(system.value, ctx)}`;
    }
  }

  if (isSetVolumeSystem(system)) {
    ctx.helperRegistry.add("sound-runtime");
    return `__masterVolume = ${buildScalarExpression(system.value, ctx)};\nfor (const __controller of __soundControllers) {\n  __applySoundConfig(__controller);\n}`;
  }

  if (isSoundControllerSystem(system)) {
    ctx.helperRegistry.add("sound-runtime");
    return `const ${buildSoundControllerBinding(system.name)} = __createSoundController(${stringify(system.sound.$refText)}, ${buildSoundOptions(system, ctx)})`;
  }

  if (isToggleSoundSystem(system)) {
    const binding = buildSoundControllerBinding(system.controller.$refText);
    ctx.helperRegistry.add("sound-runtime");
    return `${binding}.paused = !${binding}.paused`;
  }

  return "";
}
function buildSoundControllerBinding(name: string): string {
  return getSoundControllerVarName(name);
}

function buildAssignmentValue(value: AssignmentValue, ctx: PlayCanvasGenerationCtx): string {
  if (isBooleanAssignmentValue(value)) {
    return buildBooleanExpression(value, ctx);
  }

  if (isStringAssignmentValue(value)) {
    return buildStringExpression(value, ctx);
  }

  if (isScalarAssignmentValue(value)) {
    return buildScalarExpression(value, ctx);
  }

  throw new Error("Unsupported assignment value.");
}

function buildCallTarget(target: Parameters<typeof resolveCallTarget>[0]): string {
  const resolved = resolveCallTarget(target);
  if (resolved.kind === "invalid") {
    throw new Error(resolved.message);
  }

  return `${resolved.receiverRefText}.destroy()`;
}

function isBooleanAssignmentValue(value: AssignmentValue): value is BooleanExpr {
  return resolveExprType(value) === "boolean";
}

function isStringAssignmentValue(value: AssignmentValue): value is StringExpr {
  return resolveExprType(value) === "string";
}

function isScalarAssignmentValue(value: AssignmentValue): value is ScalarExpr {
  return resolveExprType(value) === "scalar";
}
