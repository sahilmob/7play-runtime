import { BooleanExprInput, ScalarExprInput, Vec2ExprInput } from "@7play/types/schema/types";
import { Bindings, LocalBindings, StatementExpressionBuildContext, System, Systems } from "./types";
import {
  getLocalVarName,
  getSoundBindingKey,
  getSoundControllerVarName,
  kvStr,
  stringify,
} from "@/lib/helper";
import { getEntityBindingKey, getSoundControllerBindingKey } from "@7play/types/schema/binding-ref";
import { ROOT_BINDING } from "@/constants";
import {
  buildBindingInvocationExpression,
  buildBindingRefExpression,
  buildExpression,
} from "@/expression";
import { normalizeSystems } from "@/normalize-systems";

export const buildSystems = (systems: Systems, bindings: Bindings, parentBinding: string) => {
  return buildSystemBlock(normalizeSystems(systems), bindings, parentBinding, new Map());
};

export const buildSystem = (
  system: System,
  bindings: Bindings,
  parentBinding: string,
  localBindings: LocalBindings,
): string => {
  const rootBinding = bindings.get(ROOT_BINDING)!;
  const expressionContext: StatementExpressionBuildContext = {
    bindings,
    localBindings,
    rootBinding,
  };

  switch (system.type) {
    case "debug-log":
      return `${rootBinding}.debug.log(${system.args.map((arg) => buildExpression("value", arg, expressionContext)).join(",")})`;
    case "kaboom":
      return `${rootBinding}.addKaboom(${buildExpression("vec2", system.position as Vec2ExprInput, expressionContext)})`;
    case "move": {
      const binding = system.entityId
        ? bindings.get(getEntityBindingKey(system.entityId))
        : parentBinding;
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.move(${buildExpression("vec2", system.by as Vec2ExprInput, expressionContext)})`;
    }
    case "rotate": {
      const binding = system.entityId
        ? bindings.get(getEntityBindingKey(system.entityId))
        : parentBinding;
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.angle = ${binding}.angle + ${buildExpression("scalar", system.by as ScalarExprInput, expressionContext)}`;
    }
    case "let": {
      const localVarName = getLocalVarName(system.id);
      localBindings.set(system.id, localVarName);
      return `let ${localVarName} = ${buildExpression("value", system.value, expressionContext)}`;
    }
    case "set":
      return `${buildBindingRefExpression(system.target, expressionContext)} = ${buildExpression("value", system.value, expressionContext)}`;
    case "set-volume":
      return `${rootBinding}.setVolume(${buildExpression("scalar", system.value as ScalarExprInput, expressionContext)})`;
    case "sound-controller": {
      const sound = bindings.get(getSoundBindingKey(system.soundId));
      if (!sound) {
        throw new Error(`Unknown sound binding: ${system.soundId}`);
      }
      const soundControllerBinding = getSoundControllerVarName(system.id);
      bindings.set(getSoundControllerBindingKey(system.id), soundControllerBinding);
      const soundControllerOptions = kvStr(system, ["id", "type", "soundId"]);
      const hasSoundControllerOptions = soundControllerOptions !== "{}";
      return `
        const ${soundControllerBinding} = ${rootBinding}.play(${stringify(sound)}${hasSoundControllerOptions ? `, ${soundControllerOptions}` : ""});
      `;
    }
    case "play-sound-once": {
      const sound = bindings.get(getSoundBindingKey(system.soundId));
      if (!sound) {
        throw new Error(`Unknown sound binding: ${system.soundId}`);
      }

      const soundOptions = kvStr(system, ["type", "soundId"]);
      const hasSoundOptions = soundOptions !== "{}";

      return `${rootBinding}.play(${stringify(sound)}${hasSoundOptions ? `, ${soundOptions}` : ""});`;
    }
    case "draw-rect": {
      const drawRectOptions = [
        `pos: ${buildExpression("vec2", system.pos as Vec2ExprInput, expressionContext)}`,
        `width: ${buildExpression("scalar", system.width as ScalarExprInput, expressionContext)}`,
        `height: ${buildExpression("scalar", system.height as ScalarExprInput, expressionContext)}`,
      ];
      if (system.color !== undefined) {
        drawRectOptions.push(`color: ${stringify(system.color)}`);
      }

      return `${rootBinding}.drawRect({ ${drawRectOptions.join(", ")} })`;
    }
    case "call":
      return buildBindingInvocationExpression(system.target, system.args ?? [], expressionContext);
    case "if": {
      const thenSystems = system.then as System[];
      const elseSystems = (system.else ?? []) as System[];
      const thenSrc = buildSystemBlock(
        thenSystems,
        bindings,
        parentBinding,
        new Map(localBindings),
      );
      const elseSrc: string = elseSystems.length
        ? buildSystemBlock(elseSystems, bindings, parentBinding, new Map(localBindings))
        : "";

      return elseSrc
        ? `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
        ${thenSrc}
      } else {
        ${elseSrc}
      }`
        : `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
        ${thenSrc}
      }`;
    }
  }

  throw new Error(`Unknown system type: ${(system as { type?: string }).type}`);
};

export const buildSystemBlock = (
  systems: readonly System[],
  bindings: Bindings,
  parentBinding: string,
  localBindings: LocalBindings,
) => {
  return systems.map((s) => buildSystem(s, bindings, parentBinding, localBindings)).join(";\n");
};
