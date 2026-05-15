import {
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
import { indentBlock } from "@/generation/utils";
import { getLocalVarName, getSoundControllerVarName, stringify } from "@/lib/helpers";
import { lower3DStatements } from "@/three-d/lowering/statements";
import type { Lowered3DStatement } from "@/three-d/lowering/types";
import { resolveExprType } from "@/three-d/semantics/expression-resolution";

export function generateSystemBlock(
  systems: readonly Statement[] | undefined,
  ctx: PlayCanvasGenerationCtx,
): string {
  return lower3DStatements(systems, ctx.entity)
    .map((system) => generateSystem(system, ctx))
    .filter(Boolean)
    .join(";\n");
}

export function generateSystem(system: Lowered3DStatement, ctx: PlayCanvasGenerationCtx): string {
  const entityBinding = getEntityBinding(ctx.entity);

  switch (system.kind) {
    case "assignLocal": {
      const binding = ctx.localBindings.get(system.local);
      if (!binding) {
        throw new Error(`Unknown local binding: ${system.local}`);
      }
      if (resolveExprType(system.value) !== "scalar") {
        throw new Error("3D local assignments only support scalar values.");
      }
      return `${binding} = ${buildScalarExpression(system.value as ScalarExpr, ctx)}`;
    }
    case "assignStateMember":
      return `${getTargetStateBinding(system.entity, entityBinding)}.${system.member} = ${buildAssignmentValue(system.value, ctx)}`;
    case "callEntity":
      return `${system.entity}.destroy()`;
    case "collectInto": {
      const workerEntity = getEntityBinding({ $type: "Entity", name: system.worker } as never);
      const workerState = getStateBinding({ $type: "Entity", name: system.worker } as never);
      const sourceState = getTargetStateBinding(undefined, entityBinding);
      const collectVar = `__collectAmount_${entityBinding}_${workerEntity}`;
      return `{
${indentBlock(`const ${collectVar} = ${sourceState}.${system.stockBinding} > 0 && ${workerState}.${system.carriedBinding} < ${workerState}.${system.capacityBinding} ? 1 : 0;
if (${collectVar} > 0) {
  ${sourceState}.${system.stockBinding} -= ${collectVar};
  ${workerState}.${system.carriedBinding} += ${collectVar};
}`)}
}`;
    }
    case "completeBuild": {
      const buildState = getTargetStateBinding(undefined, entityBinding);
      return `if (!${buildState}.${system.completeBinding} && ${buildState}.${system.progressBinding} >= ${buildState}.${system.goalBinding}) {
${indentBlock(`${buildState}.${system.completeBinding} = true`)}
}`;
    }
    case "debugLog":
      return `console.log(${system.args.map((arg) => buildStringExpression(arg, ctx)).join(", ")})`;
    case "declareLocal": {
      const binding = getLocalVarName(system.local);
      ctx.localBindings.set(system.local, binding);
      return `let ${binding} = ${buildScalarExpression(system.value, ctx)}`;
    }
    case "if": {
      const thenBlock = system.thenBranch
        .map((statement) =>
          generateSystem(statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
        )
        .filter(Boolean)
        .join(";\n");
      const elseBlock = system.elseBranch
        .map((statement) =>
          generateSystem(statement, { ...ctx, localBindings: new Map(ctx.localBindings) }),
        )
        .filter(Boolean)
        .join(";\n");
      const condition = buildBooleanExpression(system.condition, ctx);

      return elseBlock
        ? `if (${condition}) {\n${indentBlock(thenBlock)}\n} else {\n${indentBlock(elseBlock)}\n}`
        : `if (${condition}) {\n${indentBlock(thenBlock)}\n}`;
    }
    case "moveBy":
      return `${entityBinding}.setLocalPosition(__addVec3(${entityBinding}.getLocalPosition(), ${buildVec3Expression(system.by, ctx)}))`;
    case "moveTo":
      return `${entityBinding}.setLocalPosition(${buildVec3Expression(system.position, ctx)})`;
    case "createSoundController":
      ctx.helperRegistry.add("sound-runtime");
      return `const ${buildSoundControllerBinding(system.name)} = __createSoundController(${stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)})`;
    case "playSoundOnce":
      ctx.helperRegistry.add("sound-runtime");
      return `__createSoundController(${stringify(system.sound)}, ${buildSoundOptions(system.options, ctx)})`;
    case "depositInto": {
      const workerEntity = getEntityBinding({ $type: "Entity", name: system.worker } as never);
      const workerState = getStateBinding({ $type: "Entity", name: system.worker } as never);
      const buildState = getTargetStateBinding(undefined, entityBinding);
      const remainingVar = `__remaining_${entityBinding}_${workerEntity}`;
      const transferVar = `__transfer_${entityBinding}_${workerEntity}`;
      return `{
${indentBlock(`const ${remainingVar} = ${buildState}.${system.goalBinding} - ${buildState}.${system.progressBinding};
const ${transferVar} = Math.min(${workerState}.${system.carriedBinding}, Math.max(${remainingVar}, 0));
if (${transferVar} > 0) {
  ${buildState}.${system.progressBinding} += ${transferVar};
  ${workerState}.${system.carriedBinding} -= ${transferVar};
}`)}
}`;
    }
    case "rotateBy":
      return `${entityBinding}.setLocalEulerAngles(__addVec3(${entityBinding}.getLocalEulerAngles(), ${buildVec3Expression(system.by, ctx)}))`;
    case "setMasterVolume":
      ctx.helperRegistry.add("sound-runtime");
      return `app.systems.sound.volume = ${buildScalarExpression(system.value, ctx)}`;
    case "setSoundPaused":
      ctx.helperRegistry.add("sound-runtime");
      return `${buildSoundControllerBinding(system.controller)}.paused = ${String(system.paused)}`;
    case "toggleSoundPaused": {
      const binding = buildSoundControllerBinding(system.controller);
      ctx.helperRegistry.add("sound-runtime");
      return `${binding}.paused = !${binding}.paused`;
    }
  }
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

function isBooleanAssignmentValue(value: AssignmentValue): value is BooleanExpr {
  return resolveExprType(value) === "boolean";
}

function isStringAssignmentValue(value: AssignmentValue): value is StringExpr {
  return resolveExprType(value) === "string";
}

function isScalarAssignmentValue(value: AssignmentValue): value is ScalarExpr {
  return resolveExprType(value) === "scalar";
}

function getTargetStateBinding(entityName: string | undefined, entityBinding: string): string {
  if (!entityName) {
    return `${entityBinding}_state`;
  }

  return getStateBinding({ $type: "Entity", name: entityName } as never);
}
