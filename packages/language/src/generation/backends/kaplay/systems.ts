import {
  buildBooleanExpression,
  buildCallArgument,
  buildExpression,
  buildScalarExpression,
  buildTextExpression,
  buildVec2Expression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { ROOT_BINDING, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { isDeclarationPhaseSystem, isExecutionPhaseSystem } from "@/generation/phases";
import { buildSoundOptions } from "@/generation/backends/kaplay/sounds";
import {
  isArrowKeysMovementSystem,
  isCallSystem,
  isConstantVelocitySystem,
  isGenericRefExpr,
  isDebugLogSystem,
  isDrawRectSystem,
  isDrawTextSystem,
  isIfSystem,
  isKaboomSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isMoveBySystem,
  isMoveToSystem,
  isPauseSoundSystem,
  isPlaySoundOnceSystem,
  isPropertyAccess,
  isRotateSystem,
  isResumeSoundSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isSpinSystem,
  isToggleSoundSystem,
  type BooleanExpr,
  type AssignmentValue,
  type ScalarExpr,
  type Statement,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { getLocalVarName, getSoundControllerVarName, stringify } from "@/lib/helpers";
import { getInvalidCallSystemMessage, resolveCallTarget } from "@/two-d/semantics/calls";
import { getAccessMemberName } from "@/services/access-members";
import { resolveStateAccess } from "@/services/state";
import { resolveExprType } from "@/two-d/semantics/expression-resolution";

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

export const generateSystem = (system: Statement, ctx: KaplayGenerationCtx): string => {
  return withGenerationBindings(ctx.localBindings, ctx.stateBinding, () => {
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

      if (
        isGenericRefExpr(system.target) &&
        isSoundControllerRefAssignmentTarget(system.target) &&
        isPropertyAccess(system.target.access[0])
      ) {
        const member = getAccessMemberName(system.target.access[0]);
        if (!member) {
          throw new Error("Unknown sound controller assignment member.");
        }
        const suffix = `.${member}`;
        return `${buildSoundControllerBinding(system.target.target.$refText)}${suffix} = ${buildAssignmentValue(system.value)}`;
      }

      if (isGenericRefExpr(system.target)) {
        const stateResolution = resolveStateAccess(system.target.target.ref, system.target.access);
        if (stateResolution && stateResolution.kind !== "invalid") {
          if (!ctx.stateBinding) {
            throw new Error("State binding is not available in the current generation context.");
          }
          const member = getAccessMemberName(system.target.access[0]);
          if (!member) {
            throw new Error("Unknown state binding member.");
          }
          return `${ctx.stateBinding}.${member} = ${buildAssignmentValue(system.value)}`;
        }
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

function isSoundControllerRefAssignmentTarget(target: {
  target: { ref?: unknown };
  access: unknown[];
}): boolean {
  return (
    target.access.length === 1 &&
    isSoundControllerSystem(target.target.ref) &&
    resolveExprType(target) !== "vec2"
  );
}

function buildSoundControllerBinding(name: string): string {
  return getSoundControllerVarName(name);
}

function buildAssignmentValue(value: AssignmentValue): string {
  if (isStringAssignmentValue(value)) {
    return buildExpression(value);
  }

  if (isBooleanAssignmentValue(value)) {
    return buildBooleanExpression(value);
  }

  if (isScalarAssignmentValue(value)) {
    return buildScalarExpression(value);
  }

  throw new Error("Unsupported assignment value.");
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

function buildCallTarget(target: Parameters<typeof resolveCallTarget>[0]): string {
  const resolved = resolveCallTarget(target);
  if (resolved.kind === "invalid") {
    throw new Error(resolved.message);
  }

  if (resolved.kind === "controller") {
    return `${buildSoundControllerBinding(resolved.receiverRefText)}.${resolved.method}`;
  }

  return `${resolved.receiverRefText}.${resolved.method}`;
}

function generateSystemBlock(systems: Statement[] | undefined, ctx: KaplayGenerationCtx) {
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
