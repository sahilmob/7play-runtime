import {
  isBooleanStateBinding,
  isEntity,
  isScalarStateBinding,
  isStringStateBinding,
  type Entity,
} from "@/generated/ast";
import { resolveStateAccess } from "@/services/state";
import {
  buildBooleanExpression,
  buildScalarExpression,
  buildStringExpression,
} from "./expressions";
import {
  getEntityBinding,
  getStateBinding,
  getStateStringsBinding,
  type ThreeJsGenerationCtx,
} from "./shared";

export function generateStateStorage(
  entity: Entity,
  entityBinding: string,
  ctx: ThreeJsGenerationCtx,
): string {
  const numericBindings = (entity.states ?? []).filter(
    (state) => isScalarStateBinding(state) || isBooleanStateBinding(state),
  );
  const stringBindings = (entity.states ?? []).filter(isStringStateBinding);
  const lines: string[] = [];

  if (numericBindings.length > 0) {
    const fields = numericBindings.map((state) =>
      isBooleanStateBinding(state) ? `${state.name}: Types.ui8` : `${state.name}: Types.f32`,
    );
    const stateBinding = getStateBinding(entity);
    lines.push(`const ${stateBinding} = defineComponent({ ${fields.join(", ")} });`);
    lines.push(`addComponent(world, ${stateBinding}, ${entityBinding});`);

    for (const state of numericBindings) {
      if (isScalarStateBinding(state)) {
        lines.push(
          `${stateBinding}.${state.name}[${entityBinding}] = ${buildScalarExpression(state.value, ctx)};`,
        );
      } else if (isBooleanStateBinding(state)) {
        lines.push(
          `${stateBinding}.${state.name}[${entityBinding}] = ${buildBooleanExpression(state.value, ctx)};`,
        );
      }
    }
  }

  if (stringBindings.length > 0) {
    const stateStringsBinding = getStateStringsBinding(entity);
    const fields = stringBindings.map((state) => `${state.name}: []`);
    lines.push(`const ${stateStringsBinding} = { ${fields.join(", ")} };`);

    for (const state of stringBindings) {
      lines.push(
        `${stateStringsBinding}.${state.name}[${entityBinding}] = ${buildStringExpression(state.value, ctx)};`,
      );
    }
  }

  return lines.join("\n");
}

export function buildStateAccess(
  target: unknown,
  access: readonly import("@/generated/ast").Access[],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  const resolution = resolveStateAccess(target, access);
  if (!resolution || resolution.kind === "invalid") {
    return undefined;
  }

  const member = resolution.binding.name;
  if (resolution.kind === "string") {
    if (isEntity(target)) {
      return `${getStateStringsBinding(target)}.${member}[${getEntityBinding(target)}]`;
    }
    return ctx.stateStringsBinding && ctx.entityBinding
      ? `${ctx.stateStringsBinding}.${member}[${ctx.entityBinding}]`
      : "";
  }

  if (isEntity(target)) {
    return `${getStateBinding(target)}.${member}[${getEntityBinding(target)}]`;
  }

  return ctx.stateBinding && ctx.entityBinding
    ? `${ctx.stateBinding}.${member}[${ctx.entityBinding}]`
    : "";
}

export function buildStateAssignment(
  target: unknown,
  access: readonly import("@/generated/ast").Access[],
  valueSource: string,
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  const resolved = buildStateAccess(target, access, ctx);
  return resolved ? `${resolved} = ${valueSource};` : undefined;
}
