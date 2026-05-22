import type { LoweredEntityModel, LoweredExpression } from "@/lowered-model";

import type { GeneratorNames } from "./shared";
import { resolveCanonicalStateStore } from "./state";

export function emitExpression(
  expression: LoweredExpression,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, string> = new Map(),
): string {
  switch (expression.kind) {
    case "string-literal":
      return JSON.stringify(expression.value);
    case "number-literal":
      return String(expression.value);
    case "boolean-literal":
      return expression.value ? "true" : "false";
    case "delta-time":
      return `__runtime.world.time.delta`;
    case "identifier": {
      const local = locals.get(expression.name);
      return local ?? expression.name;
    }
    case "pointer":
      return `__runtime.world.input.pointerPosition.clone()`;
    case "pointer-axis":
      return `__runtime.world.input.pointerPosition.${expression.axis}`;
    case "resource":
      return JSON.stringify(expression.name);
    case "state-access": {
      const targetBinding =
        expression.entityName === entity.name
          ? binding
          : (bindingMap.get(expression.entityName) ?? expression.entityName);
      const canonicalStore = resolveCanonicalStateStore(
        entity,
        expression.entityName,
        expression.stateKey,
      );
      const storeSuffix =
        expression.category === "string"
          ? "_state_strings"
          : expression.category === "structured"
            ? "_state_objects"
            : "_state";
      const accessor = canonicalStore
        ? `${canonicalStore}[${targetBinding}]`
        : `${targetBinding}${storeSuffix}.${expression.stateKey}[${targetBinding}]`;
      return expression.category === "string"
        ? `__resolveRuntimeString(world, ${accessor})`
        : accessor;
    }
    case "property-access":
      return `${emitExpression(expression.target, entity, binding, bindingMap, names, locals)}.${expression.property}`;
    case "unary":
      return `${expression.operator}${emitExpression(expression.operand, entity, binding, bindingMap, names, locals)}`;
    case "binary":
      return emitBinaryExpression(expression, entity, binding, bindingMap, names, locals);
    case "conditional":
      return `${emitExpression(expression.condition, entity, binding, bindingMap, names, locals)} ? ${emitExpression(expression.whenTrue, entity, binding, bindingMap, names, locals)} : ${emitExpression(expression.whenFalse, entity, binding, bindingMap, names, locals)}`;
    case "vector-constructor":
      return `new Vector3(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals)).join(", ")})`;
    case "array-literal":
      return `[${expression.items
        .map((item) => emitExpression(item, entity, binding, bindingMap, names, locals))
        .join(", ")}]`;
    case "element-access":
      return `${emitExpression(expression.target, entity, binding, bindingMap, names, locals)}[${emitExpression(expression.index, entity, binding, bindingMap, names, locals)}]`;
    case "helper-call":
      if (expression.helper === "soundController") {
        return `__createSoundController(${emitExpression(expression.args[0], entity, binding, bindingMap, names, locals)}, ${emitSoundOptions(expression.args[1], entity, binding, bindingMap, names, locals)})`;
      }
      if (expression.helper === "raycast") {
        return `__raycast(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals)).join(", ")})`;
      }
      return `${expression.helper}(${expression.args.map((arg) => emitExpression(arg, entity, binding, bindingMap, names, locals)).join(", ")})`;
    case "object-literal":
      return `{ ${expression.entries
        .map(
          (entry) =>
            `${entry.key}: ${emitExpression(entry.value, entity, binding, bindingMap, names, locals)}`,
        )
        .join(", ")} }`;
    case "raw":
      return expression.text;
  }
}

export function emitSoundOptions(
  expression: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, string>,
): string {
  if (!expression || expression.kind !== "object-literal") {
    return `{}`;
  }

  return `{ ${expression.entries
    .map(
      (entry) =>
        `${entry.key}: ${emitExpression(entry.value, entity, binding, bindingMap, names, locals)}`,
    )
    .join(", ")} }`;
}

function emitBinaryExpression(
  expression: Extract<LoweredExpression, { kind: "binary" }>,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, string>,
): string {
  const left = emitExpression(expression.left, entity, binding, bindingMap, names, locals);
  const right = emitExpression(expression.right, entity, binding, bindingMap, names, locals);

  if (expression.operator === "=" && expression.right.kind === "object-literal") {
    return `${left} = Object.assign({}, ${left}, ${right})`;
  }

  return `${left} ${expression.operator} ${right}`;
}

export function emitVectorAxisExpression(
  expression: LoweredExpression,
  axis: "x" | "y" | "z",
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  locals: Map<string, string> = new Map(),
): string {
  if (expression.kind === "vector-constructor") {
    const axisIndex = axis === "x" ? 0 : axis === "y" ? 1 : 2;
    const axisExpression = expression.args[axisIndex];
    return axisExpression
      ? emitExpression(axisExpression, entity, binding, bindingMap, names, locals)
      : "0";
  }

  return `${emitExpression(expression, entity, binding, bindingMap, names, locals)}.${axis}`;
}

export function emitOverlapTarget(
  expression: LoweredExpression | undefined,
  bindingMap: Map<string, string>,
  _names: GeneratorNames,
): string | null {
  if (!expression) {
    return null;
  }

  switch (expression.kind) {
    case "identifier":
      return bindingMap.get(expression.name) ?? expression.name;
    case "resource":
      if (expression.resource === "prefab") {
        return JSON.stringify(expression.name);
      }
      return bindingMap.get(expression.name) ?? JSON.stringify(expression.name);
    case "raw":
      return expression.text;
    default:
      return null;
  }
}
