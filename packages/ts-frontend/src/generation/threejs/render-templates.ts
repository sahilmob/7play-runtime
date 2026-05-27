import type { LoweredEntityModel, LoweredExpression, LoweredProgramModel } from "@/lowered-model";

import { buildRenderTemplateDeclaration } from "./entities";
import { emitRenderOverrideInitBody, emitRenderOverrideUpdateBody } from "./components";
import { findEntity, indent, sanitizeRenderName, type LocalBinding } from "./shared";
import type { EmitStatementsFn, GeneratorNames, GeneratorState } from "./shared";

export function emitRenderCall(
  args: LoweredExpression[],
  entity: LoweredEntityModel,
  binding: string,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  state: GeneratorState,
  loopBindings: string[],
  emitStatements: EmitStatementsFn,
): string {
  const target = args[0];
  const overrides = args[1];
  const resolved = resolveRenderTarget(target, state.program);
  if (!resolved) {
    return "";
  }

  const { functionName, templateKey } = ensureRenderTemplateDeclaration(
    resolved,
    state,
    emitStatements,
  );
  const renderId = state.nextRenderStatementId++;
  const renderKey = buildRenderKey(renderId, loopBindings, locals);
  const initBody = overrides ? emitRenderOverrideInitBody(overrides, resolved.entity, names) : "";
  const updateBody = overrides
    ? emitRenderOverrideUpdateBody(overrides, resolved.entity, names)
    : "";
  const createEntity = initBody
    ? `() => {\n${indent(`const __renderEntity = ${functionName}(${binding});\n${initBody}\nreturn __renderEntity;`)}\n}`
    : `() => ${functionName}(${binding})`;
  const updateEntity = updateBody ? `(__renderEntity) => {\n${indent(updateBody)}\n}` : `undefined`;

  return `__reconcileRepeatedEntity(${binding}, ${renderKey}, ${JSON.stringify(templateKey)}, ${createEntity}, ${updateEntity});`;
}

function buildRenderKey(
  renderId: number,
  loopBindings: string[],
  locals: Map<string, LocalBinding>,
): string {
  const parts = [
    JSON.stringify(`__render:render_${renderId}`),
    ...loopBindings.map((name) => `String(${locals.get(name)?.emitted ?? name})`),
  ];
  return parts.length === 1 ? parts[0] : `[${parts.join(", ")}].join(":")`;
}

function resolveRenderTarget(
  expression: LoweredExpression | undefined,
  program: LoweredProgramModel,
): { kind: "prefab" | "entity"; name: string; entity: LoweredEntityModel } | undefined {
  if (!expression) {
    return undefined;
  }

  if (expression.kind === "resource" && expression.resource === "prefab") {
    const targetEntity = program.prefabs.get(expression.name);
    return targetEntity
      ? { kind: "prefab", name: expression.name, entity: targetEntity }
      : undefined;
  }

  if (expression.kind === "identifier") {
    const targetEntity = findEntity(program.root, expression.name);
    return targetEntity
      ? { kind: "entity", name: expression.name, entity: targetEntity }
      : undefined;
  }

  return undefined;
}

export function ensureRenderTemplateDeclaration(
  target: { kind: "prefab" | "entity"; name: string; entity: LoweredEntityModel },
  state: GeneratorState,
  emitStatements: EmitStatementsFn,
): { functionName: string; templateKey: string } {
  const templateKey = `${target.kind}:${target.name}`;
  const functionName = `__renderTemplate_${target.kind}_${sanitizeRenderName(target.name)}`;
  if (state.renderTemplateKeys.has(templateKey)) {
    return { functionName, templateKey };
  }

  state.renderTemplateKeys.add(templateKey);
  state.renderTemplateDeclarations.push(
    buildRenderTemplateDeclaration(target.entity, functionName, state, emitStatements),
  );
  return { functionName, templateKey };
}
