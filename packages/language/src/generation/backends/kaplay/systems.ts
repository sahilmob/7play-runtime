import {
  buildBooleanExpression,
  buildCallArgument,
  buildExpression,
  buildScalarExpression,
  buildTextExpression,
  buildVec2Expression,
  withLocalBindings,
} from "@/generation/backends/kaplay/expressions";
import { ROOT_BINDING, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { isDeclarationPhaseSystem, isExecutionPhaseSystem } from "@/generation/phases";
import { buildSoundOptions } from "@/generation/backends/kaplay/sounds";
import {
  isAndBooleanExpr,
  isArrowKeysMovementSystem,
  isAddScalarExpr,
  isBareScalarRefExpr,
  isBooleanLiteralExpr,
  isBuiltinScalar,
  isCallSystem,
  isControllerBooleanRefExpr,
  isControllerScalarRefExpr,
  isControllerAssignmentTarget,
  isConstantVelocitySystem,
  isDebugLogSystem,
  isDivScalarExpr,
  isDrawRectSystem,
  isDrawTextSystem,
  isEqScalarExpr,
  isEntityCallTarget,
  isEventCallTarget,
  isGtScalarExpr,
  isGteScalarExpr,
  isIfSystem,
  isEntity,
  isKaboomSystem,
  isLetSystem,
  isLocalScalarRefExpr,
  isLocalAssignmentTarget,
  isLtScalarExpr,
  isLteScalarExpr,
  isMoveBySystem,
  isMoveToSystem,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOrBooleanExpr,
  isPauseSoundSystem,
  isPlaySoundOnceSystem,
  isPropertyAccess,
  isRotateSystem,
  isResumeSoundSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerCallTarget,
  isSoundControllerSystem,
  isSpinSystem,
  isSubScalarExpr,
  isToggleSoundSystem,
  type BooleanExpr,
  type AssignmentValue,
  type CallTarget,
  type ScalarExpr,
  type System,
  type Vec2Expr,
} from "@/generated/ast";
import { getLocalVarName, getSoundControllerVarName, stringify } from "@/lib/helpers";
import { resolveControllerAccess, resolveEntityAccess } from "@/semantics/access";
import { getInvalidCallSystemMessage } from "@/semantics/calls";

type ControllerAccessLike = {
  access: Parameters<typeof resolveControllerAccess>[0];
};

export const generateSystems = (ctx: KaplayGenerationCtx) => {
  return generateSystemBlock(ctx.entity.systems, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
};

export const generateDeclarationSystems = (ctx: KaplayGenerationCtx) => {
  return generateSystemBlock((ctx.entity.systems ?? []).filter(isDeclarationPhaseSystem), {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
};

export const generateExecutableSystems = (ctx: KaplayGenerationCtx) => {
  return generateSystemBlock((ctx.entity.systems ?? []).filter(isExecutionPhaseSystem), {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
};

export const generateSystem = (system: System, ctx: KaplayGenerationCtx): string => {
  return withLocalBindings(ctx.localBindings, () => {
    const entityBinding = ctx.entity.name ?? ROOT_BINDING;
    if (isArrowKeysMovementSystem(system)) {
      const speed = buildScalarExpression(system.speed);
      return `${entityBinding}.onUpdate(() => {\n${indentBlock(buildArrowKeysMovementBody(speed, ctx))}\n})`;
    } else if (isCallSystem(system)) {
      const invalidCall = getInvalidCallSystemMessage(system);
      if (invalidCall) {
        throw new Error(invalidCall);
      }
      const args = (system.args ?? [])
        .map((arg) => buildCallArgument(arg, ROOT_BINDING))
        .join(", ");
      return `${buildCallTarget(system.target)}(${args})`;
    } else if (isConstantVelocitySystem(system)) {
      return `${entityBinding}.onUpdate(() => {\n${indentBlock(`${entityBinding}.move(${buildVec2(system.velocity, ctx)})`)}\n})`;
    } else if (isDebugLogSystem(system)) {
      return `${ROOT_BINDING}.debug.log(${system.args.map(buildExpression).join(",")});`;
    } else if (isKaboomSystem(system)) {
      return `${ROOT_BINDING}.addKaboom(${buildVec2(system.position, ctx)})`;
    } else if (isLetSystem(system)) {
      const binding = getLocalVarName(system.name);
      ctx.localBindings?.set(system.name, binding);
      return `let ${binding} = ${buildScalarExpression(system.value)}`;
    } else if (isMoveBySystem(system)) {
      return `${entityBinding}.move(${buildVec2(system.by, ctx)})`;
    } else if (isMoveToSystem(system)) {
      return `${entityBinding}.pos = ${buildVec2(system.position, ctx)}`;
    } else if (isPauseSoundSystem(system)) {
      return `${buildSoundControllerBinding(system.controller.$refText)}.paused = true`;
    } else if (isPlaySoundOnceSystem(system)) {
      const options = buildSoundOptions(system, ctx);
      return `${ROOT_BINDING}.play(${stringify(system.sound.$refText)}${options ? `, ${options}` : ""})`;
    } else if (isRotateSystem(system)) {
      return `${entityBinding}.angle += ${buildScalarExpression(system.by)}`;
    } else if (isResumeSoundSystem(system)) {
      return `${buildSoundControllerBinding(system.controller.$refText)}.paused = false`;
    } else if (isSoundControllerSystem(system)) {
      const binding = buildSoundControllerBinding(system.name);
      const options = buildSoundOptions(system, ctx);
      return `const ${binding} = ${ROOT_BINDING}.play(${stringify(system.sound.$refText)}${options ? `, ${options}` : ""})`;
    } else if (isSetSystem(system)) {
      if (isLocalAssignmentTarget(system.target)) {
        const binding = ctx.localBindings?.get(system.target.local.local);
        if (!binding) {
          throw new Error(`Unknown local binding: ${system.target.local.local}`);
        }
        return `${binding} = ${buildAssignmentValue(system.value)}`;
      }

      if (isControllerAssignmentTarget(system.target) && isPropertyAccess(system.target.access)) {
        const suffix = `.${system.target.access.member}`;
        return `${buildSoundControllerBinding(system.target.controller.$refText)}${suffix} = ${buildAssignmentValue(system.value)}`;
      }

      throw new Error(
        `Unknown assignment target type: ${(system.target as { $type?: string }).$type}`,
      );
    } else if (isSetVolumeSystem(system)) {
      return `${ROOT_BINDING}.setVolume(${buildScalarExpression(system.value)})`;
    } else if (isSpinSystem(system)) {
      const speed = buildScalarExpression(system.speed);
      return `${entityBinding}.onUpdate(() => {\n${indentBlock(`${entityBinding}.angle += (${speed} * ${ROOT_BINDING}.dt())`)}\n})`;
    } else if (isToggleSoundSystem(system)) {
      const binding = buildSoundControllerBinding(system.controller.$refText);
      return `${binding}.paused = !${binding}.paused`;
    } else if (isDrawRectSystem(system)) {
      const options = [
        `pos: ${buildVec2(system.pos, ctx)}`,
        `width: ${buildScalarExpression(system.width)}`,
        `height: ${buildScalarExpression(system.height)}`,
      ];
      if (system.color !== undefined) {
        options.push(`color: ${stringify(system.color)}`);
      }
      return `${ROOT_BINDING}.drawRect({ ${options.join(", ")} })`;
    } else if (isDrawTextSystem(system)) {
      const options = [
        `text: ${buildTextExpression(system.content)}`,
        `pos: ${buildVec2(system.pos, ctx)}`,
      ];
      if (system.size !== undefined) {
        options.push(`size: ${buildScalarExpression(system.size)}`);
      }
      return `${ROOT_BINDING}.drawText({ ${options.join(", ")} })`;
    } else if (isIfSystem(system)) {
      const thenBlock = generateSystemBlock(system.thenBranch, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      });
      const elseBlock = system.elseBranch
        ? generateSystemBlock(system.elseBranch, {
            ...ctx,
            localBindings: new Map(ctx.localBindings),
          })
        : "";
      const condition = buildBooleanExpression(system.condition);

      return elseBlock.length > 0
        ? `if (${condition}) {\n${indentBlock(thenBlock)}\n} else {\n${indentBlock(elseBlock)}\n}`
        : `if (${condition}) {\n${indentBlock(thenBlock)}\n}`;
    }

    throw new Error(`Unknown system type: ${(system as { type?: string }).type}`);
  });
};

function buildVec2(value: Vec2Expr, _ctx: KaplayGenerationCtx): string {
  return buildVec2Expression(value, ROOT_BINDING);
}

function buildSoundControllerBinding(name: string): string {
  return getSoundControllerVarName(name);
}

function buildAssignmentValue(value: AssignmentValue): string {
  if (isBooleanAssignmentValue(value)) {
    return buildBooleanExpression(value);
  }

  if (isScalarAssignmentValue(value)) {
    return buildScalarExpression(value);
  }

  throw new Error("Unsupported assignment value.");
}

function isBooleanControllerAssignmentValue(value: AssignmentValue): boolean {
  const access = getControllerAccess(value);
  return access !== undefined && resolveControllerAccess(access.access).kind === "boolean";
}

function isBooleanAssignmentValue(value: AssignmentValue): value is BooleanExpr {
  return (
    isBooleanLiteralExpr(value) ||
    isNotBooleanExpr(value) ||
    isOrBooleanExpr(value) ||
    isAndBooleanExpr(value) ||
    isEqScalarExpr(value) ||
    isNeScalarExpr(value) ||
    isGtScalarExpr(value) ||
    isGteScalarExpr(value) ||
    isLtScalarExpr(value) ||
    isLteScalarExpr(value) ||
    isBooleanControllerAssignmentValue(value)
  );
}

function isScalarAssignmentValue(value: AssignmentValue): value is ScalarExpr {
  return (
    isNumberLiteralExpr(value) ||
    isAddScalarExpr(value) ||
    isSubScalarExpr(value) ||
    isMulScalarExpr(value) ||
    isDivScalarExpr(value) ||
    isLocalScalarRefExpr(value) ||
    isScalarBareAssignmentValue(value) ||
    (isControllerScalarRefExpr(value) &&
      resolveControllerAccess(getControllerScalarRef(value)!.access).kind === "scalar")
  );
}

function isScalarBareAssignmentValue(value: AssignmentValue): boolean {
  if (!isBareScalarRefExpr(value) || value.target.ref === undefined) {
    return false;
  }

  if (isBuiltinScalar(value.target.ref)) {
    return value.access.length === 0;
  }

  return (
    isEntity(value.target.ref) &&
    resolveEntityAccess(value.target.ref, value.access).kind === "scalar"
  );
}

function getControllerAccess(value: AssignmentValue): ControllerAccessLike | undefined {
  return isControllerBooleanRefExpr(value) ? (value as ControllerAccessLike) : undefined;
}

function getControllerScalarRef(value: AssignmentValue): ControllerAccessLike | undefined {
  return isControllerScalarRefExpr(value) ? (value as ControllerAccessLike) : undefined;
}

function buildCallTarget(target: CallTarget): string {
  if (isEntityCallTarget(target)) {
    return `${target.entity.$refText}.${target.method}`;
  }

  if (isEventCallTarget(target)) {
    return `${target.event.$refText}.${target.method}`;
  }

  if (isSoundControllerCallTarget(target)) {
    return `${buildSoundControllerBinding(target.controller.$refText)}.${target.method}`;
  }

  return "";
}

function generateSystemBlock(systems: System[] | undefined, ctx: KaplayGenerationCtx) {
  return (systems ?? []).map((callback) => generateSystem(callback, ctx)).join(";\n");
}

function indentBlock(source: string): string {
  return source
    .split("\n")
    .map((line) => (line.length > 0 ? `  ${line}` : line))
    .join("\n");
}

function buildArrowKeysMovementBody(speed: string, ctx: KaplayGenerationCtx): string {
  const direction = getLocalVarName("direction");
  const entityBinding = ctx.entity.name ?? ROOT_BINDING;
  return [
    `const ${direction} = ${ROOT_BINDING}.vec2(0, 0)`,
    `if (${ROOT_BINDING}.isKeyDown("left")) { ${direction}.x = -1 }`,
    `if (${ROOT_BINDING}.isKeyDown("right")) { ${direction}.x = 1 }`,
    `if (${ROOT_BINDING}.isKeyDown("up")) { ${direction}.y = -1 }`,
    `if (${ROOT_BINDING}.isKeyDown("down")) { ${direction}.y = 1 }`,
    `if (!${direction}.isZero()) {`,
    `  ${entityBinding}.move(${direction}.unit().scale(${speed}))`,
    `}`,
  ].join("\n");
}
