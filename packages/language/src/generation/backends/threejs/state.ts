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
  resolveEntityBinding,
  resolveStateBinding,
  resolveStateStringsBinding,
  type ThreeJsGenerationCtx,
} from "./shared";
import { lower3DEntity } from "@/three-d/lowering/analysis";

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
    const generatedBindings = numericBindings.filter(
      (state) => !resolveCanonicalNumericStateStorage(entity, state.name, ctx),
    );
    const fields = generatedBindings.map((state) =>
      isBooleanStateBinding(state) ? `${state.name}: "ui8"` : `${state.name}: "f32"`,
    );
    const stateBinding = resolveStateBinding(entity, ctx);
    const numericBindingsPredeclared = ctx.predeclaredNumericStateBindings?.has(entity) === true;
    if (fields.length > 0 && !numericBindingsPredeclared) {
      lines.push(`const ${stateBinding} = createStoreComponent({ ${fields.join(", ")} });`);
      lines.push(`addComponent(world, ${stateBinding}, ${entityBinding});`);
    } else if (fields.length > 0 && numericBindingsPredeclared) {
      lines.push(`addComponent(world, ${stateBinding}, ${entityBinding});`);
    }

    for (const state of numericBindings) {
      const canonical = resolveCanonicalNumericStateStorage(entity, state.name, ctx);
      if (canonical) {
        if (!lines.includes(`addComponent(world, ${canonical.component}, ${entityBinding});`)) {
          lines.push(`addComponent(world, ${canonical.component}, ${entityBinding});`);
        }
        lines.push(
          `${canonical.store}[${entityBinding}] = ${
            isScalarStateBinding(state)
              ? buildScalarExpression(state.value, ctx)
              : buildBooleanExpression(state.value, ctx)
          };`,
        );
      } else if (isScalarStateBinding(state)) {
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
    const stateStringsBinding = resolveStateStringsBinding(entity, ctx);
    const fields = stringBindings.map((state) => `${state.name}: "ui32"`);
    if (ctx.predeclaredStringStateBindings?.has(entity) !== true) {
      lines.push(`const ${stateStringsBinding} = createStoreComponent({ ${fields.join(", ")} });`);
      lines.push(`addComponent(world, ${stateStringsBinding}, ${entityBinding});`);
    } else if (fields.length > 0) {
      lines.push(`addComponent(world, ${stateStringsBinding}, ${entityBinding});`);
    }

    for (const state of stringBindings) {
      lines.push(
        `${stateStringsBinding}.${state.name}[${entityBinding}] = __internRuntimeString(world, ${buildStringExpression(state.value, ctx)});`,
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
      return `__resolveRuntimeString(world, ${resolveStateStringsBinding(target, ctx)}.${member}[${resolveEntityBinding(target, ctx)}])`;
    }
    return ctx.currentStateStringsBinding && ctx.currentEntityBinding
      ? `__resolveRuntimeString(world, ${ctx.currentStateStringsBinding}.${member}[${ctx.currentEntityBinding}])`
      : "";
  }

  if (isEntity(target)) {
    const canonical = resolveCanonicalNumericStateStorage(target, member, ctx);
    if (canonical) {
      return `${canonical.store}[${resolveEntityBinding(target, ctx)}]`;
    }
    return `${resolveStateBinding(target, ctx)}.${member}[${resolveEntityBinding(target, ctx)}]`;
  }

  const localCanonical = resolveCanonicalNumericStateStorage(ctx.entity, member, ctx);
  if (localCanonical) {
    return `${localCanonical.store}[${ctx.currentEntityBinding}]`;
  }
  return ctx.currentStateBinding && ctx.currentEntityBinding
    ? `${ctx.currentStateBinding}.${member}[${ctx.currentEntityBinding}]`
    : "";
}

export function resolveStateStoreRef(
  target: unknown,
  access: readonly import("@/generated/ast").Access[],
  ctx: ThreeJsGenerationCtx,
): { index: string; store: string } | undefined {
  const resolution = resolveStateAccess(target, access);
  if (!resolution || resolution.kind === "invalid") {
    return undefined;
  }

  const member = resolution.binding.name;
  if (isEntity(target)) {
    const index = resolveEntityBinding(target, ctx);
    const canonical = resolveCanonicalNumericStateStorage(target, member, ctx);
    if (canonical) {
      return { index, store: canonical.store };
    }
    return {
      index,
      store: `${resolveStateBinding(target, ctx)}.${member}`,
    };
  }

  if (!ctx.currentEntityBinding) {
    return undefined;
  }
  const localCanonical = resolveCanonicalNumericStateStorage(ctx.entity, member, ctx);
  if (localCanonical) {
    return { index: ctx.currentEntityBinding, store: localCanonical.store };
  }
  return ctx.currentStateBinding
    ? {
        index: ctx.currentEntityBinding,
        store: `${ctx.currentStateBinding}.${member}`,
      }
    : undefined;
}

export function buildStateAssignment(
  target: unknown,
  access: readonly import("@/generated/ast").Access[],
  valueSource: string,
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  const resolution = resolveStateAccess(target, access);
  if (resolution?.kind === "string") {
    const member = resolution.binding.name;
    if (isEntity(target)) {
      return `${resolveStateStringsBinding(target, ctx)}.${member}[${resolveEntityBinding(target, ctx)}] = __internRuntimeString(world, ${valueSource});`;
    }
    return ctx.currentStateStringsBinding && ctx.currentEntityBinding
      ? `${ctx.currentStateStringsBinding}.${member}[${ctx.currentEntityBinding}] = __internRuntimeString(world, ${valueSource});`
      : undefined;
  }
  const resolved = buildStateAccess(target, access, ctx);
  return resolved ? `${resolved} = ${valueSource};` : undefined;
}

export function resolveCanonicalNumericStateStorage(
  entity: Entity,
  member: string,
  ctx: ThreeJsGenerationCtx,
): { component: string; store: string } | undefined {
  const lowered = ctx.loweredProgram?.entities.get(entity) ?? lower3DEntity(entity);
  if (lowered.interactions.dragSource?.draggingBindingName === member) {
    return { component: "DragState", store: "DragState.active" };
  }
  if (lowered.interactions.joystick?.movingBindingName === member) {
    return { component: "JoystickState", store: "JoystickState.active" };
  }
  return undefined;
}

export function resolveCanonicalNumericStateStorageByName(
  entityName: string,
  member: string,
  ctx: ThreeJsGenerationCtx,
): { component: string; store: string } | undefined {
  const entity = ctx.loweredProgram?.namedEntities.find(
    (candidate) => candidate.name === entityName,
  );
  return entity ? resolveCanonicalNumericStateStorage(entity, member, ctx) : undefined;
}
