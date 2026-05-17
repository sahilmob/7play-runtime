import {
  buildBooleanExpression,
  buildCallArgument,
  buildExpression,
  buildScalarExpression,
  buildTextExpression,
  buildVec2Expression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { buildSoundOptions } from "@/generation/backends/kaplay/sounds";
import {
  ROOT_BINDING,
  getStateBinding,
  type KaplayGenerationCtx,
} from "@/generation/backends/kaplay/shared";
import { indentBlock } from "@/generation/utils";
import {
  type AssignmentValue,
  type BooleanExpr,
  type ScalarExpr,
  type StringExpr,
  type Vec2Expr,
} from "@/generated/ast";
import { getLocalVarName, getSoundControllerVarName, stringify } from "@/lib/helpers";
import { resolveExprType } from "@/two-d/semantics/expression-resolution";
import { lower2DEntity } from "@/two-d/lowering/analysis";
import type { Lowered2DStatement } from "@/two-d/lowering/types";

export const generateSystems = (ctx: KaplayGenerationCtx) => {
  const loweredEntity = ctx.loweredEntity ?? lower2DEntity(ctx.entity);
  return generateSystemBlock(
    [...loweredEntity.declarationSystems, ...loweredEntity.executionSystems],
    {
      ...ctx,
      localBindings: new Map(ctx.localBindings),
    },
  );
};

export const generateDeclarationSystems = (ctx: KaplayGenerationCtx) => {
  const loweredEntity = ctx.loweredEntity ?? lower2DEntity(ctx.entity);
  return generateSystemBlock(loweredEntity.declarationSystems, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
};

export const generateExecutableSystems = (ctx: KaplayGenerationCtx) => {
  const loweredEntity = ctx.loweredEntity ?? lower2DEntity(ctx.entity);
  return generateSystemBlock(loweredEntity.executionSystems, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
};

export const generateSystem = (system: Lowered2DStatement, ctx: KaplayGenerationCtx): string => {
  return withGenerationBindings(ctx.localBindings, ctx.stateBinding, () => {
    const entityBinding = ctx.entity.name ?? ROOT_BINDING;

    switch (system.kind) {
      case "assignLocal": {
        const binding = ctx.localBindings?.get(system.local);
        if (!binding) {
          throw new Error(`Unknown local binding: ${system.local}`);
        }
        return `${binding} = ${buildAssignmentValue(system.value)}`;
      }
      case "assignSoundControllerMember":
        return `${buildSoundControllerBinding(system.controller)}.${system.member} = ${buildAssignmentValue(system.value)}`;
      case "assignStateMember":
        return `${getTargetStateBinding(system.entity, ctx)}.${system.member} = ${buildAssignmentValue(system.value)}`;
      case "debugLog":
        return `${ROOT_BINDING}.debug.log(${system.args.map(buildExpression).join(",")});`;
      case "declareLocal": {
        const binding = getLocalVarName(system.local);
        ctx.localBindings?.set(system.local, binding);
        return `let ${binding} = ${buildScalarExpression(system.value)}`;
      }
      case "declareLocalVec2": {
        const binding = getLocalVarName(system.local);
        ctx.localBindings?.set(system.local, binding);
        return `const ${binding} = ${ROOT_BINDING}.vec2(${system.x}, ${system.y})`;
      }
      case "drawRect": {
        const options = [
          `pos: ${buildVec2(system.pos, ctx)}`,
          `width: ${buildScalarExpression(system.width)}`,
          `height: ${buildScalarExpression(system.height)}`,
        ];
        if (system.color !== undefined) {
          options.push(`color: ${stringify(system.color)}`);
        }
        return `${ROOT_BINDING}.drawRect({ ${options.join(", ")} })`;
      }
      case "drawText": {
        const options = [
          `text: ${buildTextExpression(system.content)}`,
          `pos: ${buildVec2(system.pos, ctx)}`,
        ];
        if (system.size !== undefined) {
          options.push(`size: ${buildScalarExpression(system.size)}`);
        }
        return `${ROOT_BINDING}.drawText({ ${options.join(", ")} })`;
      }
      case "callController": {
        const args = system.args.map((arg) => buildCallArgument(arg, ROOT_BINDING)).join(", ");
        return `${buildSoundControllerBinding(system.controller)}.${system.method}(${args})`;
      }
      case "callEntity": {
        const args = system.args.map((arg) => buildCallArgument(arg, ROOT_BINDING)).join(", ");
        return `${system.entity}.${system.method}(${args})`;
      }
      case "callEvent":
        return `${system.event}.${system.method}()`;
      case "if": {
        const thenBlock = generateSystemBlock(system.thenBranch, {
          ...ctx,
          localBindings: new Map(ctx.localBindings),
        });
        const elseBlock =
          system.elseBranch.length > 0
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
      case "repeat": {
        const loopBinding = getLocalVarName(system.local);
        const limitBinding = `${loopBinding}_count`;
        const loopLocals = new Map(ctx.localBindings);
        loopLocals.set(system.local, loopBinding);
        const count = buildScalarExpression(system.count);
        const body = generateSystemBlock(system.body, {
          ...ctx,
          localBindings: loopLocals,
        });
        return `for (let ${loopBinding} = 0, ${limitBinding} = Math.max(0, Math.floor(${count})); ${loopBinding} < ${limitBinding}; ${loopBinding} += 1) {\n${indentBlock(body)}\n}`;
      }
      case "kaboom":
        return `${ROOT_BINDING}.addKaboom(${buildVec2(system.position, ctx)})`;
      case "moveBy":
        return `${entityBinding}.move(${buildVec2(system.by, ctx)})`;
      case "moveByNormalizedVec2IfNonZero": {
        const binding = getRequiredLocalBinding(system.local, ctx);
        return `if (!${binding}.isZero()) {\n${indentBlock(`${entityBinding}.move(${binding}.unit().scale(${buildScalarExpression(system.scale)}))`)}\n}`;
      }
      case "moveTo":
        return `${entityBinding}.pos = ${buildVec2(system.position, ctx)}`;
      case "onUpdate": {
        const body = generateSystemBlock(system.body, {
          ...ctx,
          localBindings: new Map(ctx.localBindings),
        });
        return `${entityBinding}.onUpdate(() => {\n${indentBlock(body)}\n})`;
      }
      case "createSoundController": {
        const binding = buildSoundControllerBinding(system.name);
        const options = buildSoundOptions(system.options, ctx);
        return `const ${binding} = ${ROOT_BINDING}.play(${stringify(system.sound)}${options ? `, ${options}` : ""})`;
      }
      case "playSoundOnce": {
        const options = buildSoundOptions(system.options, ctx);
        return `${ROOT_BINDING}.play(${stringify(system.sound)}${options ? `, ${options}` : ""})`;
      }
      case "rotateBy":
        return `${entityBinding}.angle += ${buildScalarExpression(system.by)}`;
      case "rotateByDelta":
        return `${entityBinding}.angle += (${buildScalarExpression(system.speed)} * ${ROOT_BINDING}.dt())`;
      case "setVec2AxisOnKeyDown": {
        const binding = getRequiredLocalBinding(system.local, ctx);
        return `if (${ROOT_BINDING}.isKeyDown(${stringify(system.key)})) { ${binding}.${system.axis} = ${system.value} }`;
      }
      case "setMasterVolume":
        return `${ROOT_BINDING}.setVolume(${buildScalarExpression(system.value)})`;
      case "setSoundPaused":
        return `${buildSoundControllerBinding(system.controller)}.paused = ${String(system.paused)}`;
      case "toggleSoundPaused": {
        const binding = buildSoundControllerBinding(system.controller);
        return `${binding}.paused = !${binding}.paused`;
      }
    }
  });
};

function buildVec2(value: Vec2Expr, _ctx: KaplayGenerationCtx): string {
  return buildVec2Expression(value, ROOT_BINDING);
}

function getTargetStateBinding(entityName: string | undefined, ctx: KaplayGenerationCtx): string {
  if (!entityName) {
    if (!ctx.stateBinding) {
      throw new Error("State binding is not available in the current generation context.");
    }
    return ctx.stateBinding;
  }

  return getStateBinding({ $type: "Entity", name: entityName } as never);
}

function buildSoundControllerBinding(name: string): string {
  return getSoundControllerVarName(name);
}

function getRequiredLocalBinding(local: string, ctx: KaplayGenerationCtx): string {
  const binding = ctx.localBindings?.get(local);
  if (!binding) {
    throw new Error(`Unknown local binding: ${local}`);
  }
  return binding;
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

function generateSystemBlock(
  systems: readonly Lowered2DStatement[] | undefined,
  ctx: KaplayGenerationCtx,
) {
  const lines = (systems ?? []).map((system) => generateSystem(system, ctx));
  let output = "";
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) continue;
    if (output.length > 0) {
      const previous = lines[index - 1]?.trimEnd() ?? "";
      output += previous.endsWith("}") ? "\n" : ";\n";
    }
    output += line;
  }
  return output;
}
