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
    if (fields.length > 0) {
      lines.push(`const ${stateBinding} = createStoreComponent({ ${fields.join(", ")} });`);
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
      return `${resolveStateStringsBinding(target, ctx)}.${member}[${resolveEntityBinding(target, ctx)}]`;
    }
    return ctx.currentStateStringsBinding && ctx.currentEntityBinding
      ? `${ctx.currentStateStringsBinding}.${member}[${ctx.currentEntityBinding}]`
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

export function buildStateAssignment(
  target: unknown,
  access: readonly import("@/generated/ast").Access[],
  valueSource: string,
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  const resolved = buildStateAccess(target, access, ctx);
  return resolved ? `${resolved} = ${valueSource};` : undefined;
}

export function resolveCanonicalNumericStateStorage(
  entity: Entity,
  member: string,
  ctx: ThreeJsGenerationCtx,
): { component: string; store: string } | undefined {
  const lowered = ctx.loweredProgram?.entities.get(entity) ?? lower3DEntity(entity);
  if (lowered.interactions.sourceZone?.stockBindingName === member) {
    return { component: "SourceStockState", store: "SourceStockState.stock" };
  }
  if (lowered.interactions.buildZone?.progressBindingName === member) {
    return { component: "BuildProgressState", store: "BuildProgressState.progress" };
  }
  if (lowered.interactions.buildZone?.goalBindingName === member) {
    return { component: "BuildProgressState", store: "BuildProgressState.goal" };
  }
  if (lowered.interactions.buildZone?.completeBindingName === member) {
    return { component: "BuildProgressState", store: "BuildProgressState.complete" };
  }
  if (lowered.interactions.buildZone?.hoveredBindingName === member) {
    return { component: "BuildProgressState", store: "BuildProgressState.hovered" };
  }
  if (lowered.interactions.dragSource?.draggingBindingName === member) {
    return { component: "DragState", store: "DragState.active" };
  }
  if (lowered.interactions.joystick?.movingBindingName === member) {
    return { component: "JoystickState", store: "JoystickState.active" };
  }
  if (lowered.interactions.carrier?.carriedBindingName === member) {
    return { component: "CarrierState", store: "CarrierState.carried" };
  }
  if (lowered.interactions.carrier?.capacityBindingName === member) {
    return { component: "CarrierState", store: "CarrierState.capacity" };
  }
  if (lowered.interactions.collector?.amountBindingName === member) {
    return { component: "CollectorState", store: "CollectorState.amount" };
  }
  if (lowered.interactions.activatable?.unlockedBindingName === member) {
    return { component: "ActivationState", store: "ActivationState.unlocked" };
  }
  const carrier = findCarrierBindings(entity);
  if (carrier.carriedBindingName === member) {
    return { component: "CarrierState", store: "CarrierState.carried" };
  }
  if (carrier.capacityBindingName === member) {
    return { component: "CarrierState", store: "CarrierState.capacity" };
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

function findCarrierBindings(entity: Entity): {
  capacityBindingName?: string;
  carriedBindingName?: string;
} {
  const result: { capacityBindingName?: string; carriedBindingName?: string } = {};
  for (const component of entity.components) {
    if (component.$type !== "CarrierComponent") {
      continue;
    }
    const carrier = component as import("@/generated/ast").CarrierComponent;
    result.carriedBindingName ??= carrier.carried.$refText;
    result.capacityBindingName ??= carrier.capacity.$refText;
  }
  return result;
}
