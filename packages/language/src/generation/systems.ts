import { GenerationCtx } from "@/generation/shared.js";
import { buildExpression } from "@/generation/expressions.js";
import { isDebugLogSystem, System } from "@/generated/ast.js";

export const generateSystems = (ctx: GenerationCtx) => {
  return ctx.entity.systems.map((s) => generateSystem(s, ctx)).join(";\n");
};

export const generateSystem = (system: System, ctx: GenerationCtx): string => {
  if (isDebugLogSystem(system)) {
    return `${ctx.rootBinding}.debug.log(${system.args.map((arg) => buildExpression(arg)).join(",")})`;
  }

  // switch (system) {
  //   case "debug-log":
  //     return `${rootBinding}.debug.log(${system.args.map((arg) => buildExpression("value", arg, expressionContext)).join(",")})`;
  //   case "kaboom":
  //     return `${rootBinding}.addKaboom(${buildExpression("vec2", system.position as Vec2ExprInput, expressionContext)})`;
  //   case "move": {
  //     const binding = system.entityId
  //       ? bindings.get(getEntityBindingKey(system.entityId))
  //       : parentBinding;
  //     if (!binding) {
  //       throw new Error(`Unknown entity binding: ${system.entityId}`);
  //     }
  //     return `${binding}.move(${buildExpression("vec2", system.by as Vec2ExprInput, expressionContext)})`;
  //   }
  //   case "rotate": {
  //     const binding = system.entityId
  //       ? bindings.get(getEntityBindingKey(system.entityId))
  //       : parentBinding;
  //     if (!binding) {
  //       throw new Error(`Unknown entity binding: ${system.entityId}`);
  //     }
  //     return `${binding}.angle = ${binding}.angle + ${buildExpression("scalar", system.by as ScalarExprInput, expressionContext)}`;
  //   }
  //   case "let": {
  //     const localVarName = getLocalVarName(system.id);
  //     localBindings.set(system.id, localVarName);
  //     return `let ${localVarName} = ${buildExpression("value", system.value, expressionContext)}`;
  //   }
  //   case "set":
  //     return `${buildBindingRefExpression(system.target, expressionContext)} = ${buildExpression("value", system.value, expressionContext)}`;
  //   case "set-volume":
  //     return `${rootBinding}.setVolume(${buildExpression("scalar", system.value as ScalarExprInput, expressionContext)})`;
  //   case "sound-controller": {
  //     const sound = bindings.get(getSoundBindingKey(system.soundId));
  //     if (!sound) {
  //       throw new Error(`Unknown sound binding: ${system.soundId}`);
  //     }
  //     const soundControllerBinding = getSoundControllerVarName(system.id);
  //     bindings.set(
  //       getSoundControllerBindingKey(system.id),
  //       soundControllerBinding,
  //     );
  //     const soundControllerOptions = kvStr(system, ["id", "type", "soundId"]);
  //     const hasSoundControllerOptions = soundControllerOptions !== "{}";
  //     return `
  //       const ${soundControllerBinding} = ${rootBinding}.play(${stringify(sound)}${hasSoundControllerOptions ? `, ${soundControllerOptions}` : ""});
  //     `;
  //   }
  //   case "play-sound-once": {
  //     const sound = bindings.get(getSoundBindingKey(system.soundId));
  //     if (!sound) {
  //       throw new Error(`Unknown sound binding: ${system.soundId}`);
  //     }

  //     const soundOptions = kvStr(system, ["type", "soundId"]);
  //     const hasSoundOptions = soundOptions !== "{}";

  //     return `${rootBinding}.play(${stringify(sound)}${hasSoundOptions ? `, ${soundOptions}` : ""});`;
  //   }
  //   case "draw-rect": {
  //     const drawRectOptions = [
  //       `pos: ${buildExpression("vec2", system.pos as Vec2ExprInput, expressionContext)}`,
  //       `width: ${buildExpression("scalar", system.width as ScalarExprInput, expressionContext)}`,
  //       `height: ${buildExpression("scalar", system.height as ScalarExprInput, expressionContext)}`,
  //     ];
  //     if (system.color !== undefined) {
  //       drawRectOptions.push(`color: ${stringify(system.color)}`);
  //     }

  //     return `${rootBinding}.drawRect({ ${drawRectOptions.join(", ")} })`;
  //   }
  //   case "call":
  //     return buildBindingInvocationExpression(
  //       system.target,
  //       system.args ?? [],
  //       expressionContext,
  //     );
  //   case "if": {
  //     const thenSystems = system.then as System[];
  //     const elseSystems = (system.else ?? []) as System[];
  //     const thenSrc = buildSystemBlock(
  //       thenSystems,
  //       bindings,
  //       parentBinding,
  //       new Map(localBindings),
  //     );
  //     const elseSrc: string = elseSystems.length
  //       ? buildSystemBlock(
  //           elseSystems,
  //           bindings,
  //           parentBinding,
  //           new Map(localBindings),
  //         )
  //       : "";

  //     return elseSrc
  //       ? `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
  //       ${thenSrc}
  //     } else {
  //       ${elseSrc}
  //     }`
  //       : `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
  //       ${thenSrc}
  //     }`;
  //   }
  // }

  throw new Error(`Unknown system type: ${(system as { type?: string }).type}`);
};
