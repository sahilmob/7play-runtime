import type { LoweredEntityModel, LoweredExpression, LoweredStatement } from "@/lowered-model";

import { emitExpression, emitSoundOptions } from "./expressions";
import { emitMoveLike } from "./motion";
import { emitRenderCall } from "./render-templates";
import { resolveCanonicalStateStore } from "./state";
import { indent } from "./shared";
import type { GeneratorNames, GeneratorState } from "./shared";

export function emitStatements(
  statements: LoweredStatement[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  locals: Map<string, string> = new Map(),
  loopBindings: string[] = [],
): string {
  return statements
    .map((statement) =>
      emitStatement(statement, entity, binding, bindingMap, locals, names, state, loopBindings),
    )
    .filter(Boolean)
    .join("\n");
}

function emitStatement(
  statement: LoweredStatement,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  loopBindings: string[],
): string {
  switch (statement.kind) {
    case "if": {
      const condition = emitExpression(
        statement.condition,
        entity,
        binding,
        bindingMap,
        names,
        locals,
      );
      const thenBody = emitStatements(
        statement.thenBody,
        entity,
        binding,
        bindingMap,
        names,
        state,
        new Map(locals),
        loopBindings,
      );
      const elseBody = statement.elseBody
        ? emitStatements(
            statement.elseBody,
            entity,
            binding,
            bindingMap,
            names,
            state,
            new Map(locals),
            loopBindings,
          )
        : "";
      return elseBody
        ? `if (${condition}) {\n${indent(thenBody)}\n} else {\n${indent(elseBody)}\n}`
        : `if (${condition}) {\n${indent(thenBody)}\n}`;
    }
    case "for": {
      const loopLocals = new Map(locals);
      const initializer =
        statement.initializerDeclarations && statement.initializerDeclarations.length > 0
          ? `const ${statement.initializerDeclarations
              .map((declaration) => {
                loopLocals.set(declaration.name, declaration.name);
                return declaration.initializer
                  ? `${declaration.name} = ${emitExpression(
                      declaration.initializer,
                      entity,
                      binding,
                      bindingMap,
                      names,
                      loopLocals,
                    )}`
                  : declaration.name;
              })
              .join(", ")}`
          : (statement.initializerText ?? "");
      const condition = statement.condition
        ? emitExpression(statement.condition, entity, binding, bindingMap, names, loopLocals)
        : "";
      const body = emitStatements(
        statement.body,
        entity,
        binding,
        bindingMap,
        names,
        state,
        loopLocals,
        [...loopBindings, ...(statement.initializerDeclarations?.map((d) => d.name) ?? [])],
      );
      return `for (${initializer}; ${condition}; ${statement.incrementorText ?? ""}) {\n${indent(body)}\n}`;
    }
    case "for-of": {
      const loopLocals = new Map(locals);
      loopLocals.set(statement.itemName, statement.itemName);
      const iterable = emitExpression(
        statement.iterable,
        entity,
        binding,
        bindingMap,
        names,
        loopLocals,
      );
      const body = emitStatements(
        statement.body,
        entity,
        binding,
        bindingMap,
        names,
        state,
        loopLocals,
        [...loopBindings, statement.itemName],
      );
      return `for (const ${statement.itemName} of ${iterable}) {\n${indent(body)}\n}`;
    }
    case "const": {
      locals.set(statement.name, statement.name);
      return `const ${statement.name} = ${emitExpression(statement.initializer, entity, binding, bindingMap, names, locals)};`;
    }
    case "helper-call":
      return emitHelperCall(
        statement.helper,
        statement.args,
        entity,
        binding,
        bindingMap,
        locals,
        names,
        state,
        loopBindings,
      );
    case "while-overlapping":
      return "";
    case "state-assignment": {
      if (!statement.stateKey) {
        return "";
      }
      const targetBinding = bindingMap.get(statement.entityName) ?? statement.entityName;
      const canonicalStore = resolveCanonicalStateStore(
        entity,
        statement.entityName,
        statement.stateKey,
      );
      const storeSuffix = statement.category === "string" ? "_state_strings" : "_state";
      const assignedValue = emitExpression(
        statement.value,
        entity,
        binding,
        bindingMap,
        names,
        locals,
      );
      const wrappedValue =
        statement.category === "string"
          ? `__internRuntimeString(world, ${assignedValue})`
          : assignedValue;
      const targetAccessor = canonicalStore
        ? `${canonicalStore}[${targetBinding}]`
        : `${targetBinding}${storeSuffix}.${statement.stateKey}[${targetBinding}]`;
      const nextValue =
        statement.category === "structured" &&
        statement.operator === "=" &&
        statement.value.kind === "object-literal"
          ? `Object.assign({}, ${targetAccessor}, ${wrappedValue})`
          : wrappedValue;
      return `${targetAccessor} = ${nextValue};`;
    }
    case "expression":
      return `${emitExpression(statement.expression, entity, binding, bindingMap, names, locals)};`;
  }
}

function emitHelperCall(
  helper: string,
  args: LoweredExpression[],
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, string>,
  names: GeneratorNames,
  state: GeneratorState,
  loopBindings: string[],
): string {
  switch (helper) {
    case "moveBy":
      return emitMoveLike("Position", "+=", args[0], entity, binding, bindingMap, locals, names);
    case "moveTo":
      return emitMoveLike("Position", "=", args[0], entity, binding, bindingMap, locals, names);
    case "rotateBy":
      return emitMoveLike("Rotation", "+=", args[0], entity, binding, bindingMap, locals, names);
    case "toggleSound": {
      const controller = emitExpression(args[0], entity, binding, bindingMap, names, locals);
      return `${controller}.paused = !${controller}.paused;`;
    }
    case "pauseSound": {
      const controller = emitExpression(args[0], entity, binding, bindingMap, names, locals);
      return `${controller}.paused = true;`;
    }
    case "resumeSound": {
      const controller = emitExpression(args[0], entity, binding, bindingMap, names, locals);
      return `${controller}.paused = false;`;
    }
    case "setVolume":
      return `audioListener.setMasterVolume?.(${emitExpression(args[0], entity, binding, bindingMap, names, locals)});`;
    case "playSoundOnce":
      return `__createSoundController(${emitExpression(args[0], entity, binding, bindingMap, names, locals)}, ${emitSoundOptions(args[1], entity, binding, bindingMap, names, locals)});`;
    case "destroy":
      return `__queueDestroyEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals)});`;
    case "activate":
      return `__activateEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals)});`;
    case "deactivate":
      return `__deactivateEntity(${emitExpression(args[0], entity, binding, bindingMap, names, locals)});`;
    case "render":
      return emitRenderCall(
        args,
        entity,
        binding,
        locals,
        names,
        state,
        loopBindings,
        emitStatements,
      );
    case "log":
      return `console.log(${args
        .map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals))
        .join(", ")});`;
    default:
      return "";
  }
}
