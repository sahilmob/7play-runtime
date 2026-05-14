import { isExecutionPhaseSystem, isDeclarationPhaseSystem } from "@/generation/phases";
import {
  isCallSystem,
  isDebugLog3DSystem,
  isIfSystem,
  isLetSystem,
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
  type SetSystem,
  type Statement,
} from "@/generated/ast";
import { indentBlock } from "@/generation/utils";
import { resolveCallTarget } from "@/three-d/semantics/calls";
import {
  buildAssignmentValue,
  buildBooleanExpression,
  buildScalarExpression,
  buildStringExpression,
  buildVec3Axis,
  buildVec3Expression,
} from "./expressions";
import { generatePlaySoundOnceSystem, generateSoundControllerSystem } from "./sounds";
import { getLocalName, getSoundControllerBinding, type ThreeJsGenerationCtx } from "./shared";
import { buildStateAssignment } from "./state";

export function generateDeclarationSystems(
  binding: string,
  systems: Statement[] | undefined,
  ctx: ThreeJsGenerationCtx,
): string[] {
  return (systems ?? [])
    .filter(isDeclarationPhaseSystem)
    .map((system) =>
      generateSystem(binding, system, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean);
}

export function generateExecutableSystems(
  binding: string,
  systems: Statement[] | undefined,
  ctx: ThreeJsGenerationCtx,
): string[] {
  return (systems ?? [])
    .filter(isExecutionPhaseSystem)
    .map((system) =>
      generateSystem(binding, system, { ...ctx, localBindings: new Map(ctx.localBindings) }),
    )
    .filter(Boolean);
}

export function generateSystem(
  binding: string,
  system: Statement,
  ctx: ThreeJsGenerationCtx,
): string {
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
    return generateSoundControllerSystem(system, ctx);
  }
  if (isPlaySoundOnceSystem(system)) {
    return generatePlaySoundOnceSystem(system, ctx);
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

function buildSetSystem(system: SetSystem, ctx: ThreeJsGenerationCtx): string {
  if (system.target.$type === "LocalAssignmentTarget") {
    const local = ctx.localBindings.get(system.target.local.local);
    if (!local) throw new Error(`Unknown local: ${system.target.local.local}`);
    return `${local} = ${buildAssignmentValue(system.value, ctx)};`;
  }

  if (system.target.$type === "GenericRefExpr") {
    const assignment = buildStateAssignment(
      system.target.target.ref,
      system.target.access,
      buildAssignmentValue(system.value, ctx),
      ctx,
    );
    if (assignment) {
      return assignment;
    }
  }
  return "";
}
