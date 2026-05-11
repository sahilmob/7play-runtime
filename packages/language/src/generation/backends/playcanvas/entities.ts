import { generateComponents } from "@/generation/backends/playcanvas/components";
import {
  buildBooleanExpression,
  buildScalarExpression,
  buildStringExpression,
} from "@/generation/backends/playcanvas/expressions";
import { generateEvents } from "@/generation/backends/playcanvas/events";
import { generateSystemBlock } from "@/generation/backends/playcanvas/systems";
import {
  type PlayCanvasGenerationCtx,
  getEntityBinding,
  getStateBinding,
} from "@/generation/backends/playcanvas/shared";
import { isBooleanStateBinding, isScalarStateBinding, isStringStateBinding } from "@/generated/ast";

export function generateEntity(ctx: PlayCanvasGenerationCtx): string {
  const entityBinding = getEntityBinding(ctx.entity);
  const entityName = ctx.entity.name ?? "root";
  const state = generateStateBinding(ctx);
  const components = generateComponents(ctx.entity.components, ctx);
  const systems = generateSystemBlock(ctx.entity.systems, {
    ...ctx,
    localBindings: new Map(ctx.localBindings),
  });
  const events = generateEvents(ctx);
  const children = ctx.entity.children
    .map((child) =>
      generateEntity({
        entity: child,
        parentBinding: entityBinding,
        localBindings: new Map(ctx.localBindings),
        stateBinding: getStateBinding(child),
      }),
    )
    .join("\n");

  return [
    `const ${entityBinding} = new pc.Entity(${JSON.stringify(entityName)});`,
    `${ctx.parentBinding}.addChild(${entityBinding});`,
    state,
    components,
    systems,
    events,
    children,
  ]
    .filter(Boolean)
    .join("\n");
}

function generateStateBinding(ctx: PlayCanvasGenerationCtx): string {
  if ((ctx.entity.states?.length ?? 0) === 0) {
    return "";
  }

  const lines = [`const ${ctx.stateBinding} = {};`];

  for (const state of ctx.entity.states ?? []) {
    if (isScalarStateBinding(state)) {
      lines.push(`${ctx.stateBinding}.${state.name} = ${buildScalarExpression(state.value, ctx)};`);
      continue;
    }

    if (isBooleanStateBinding(state)) {
      lines.push(
        `${ctx.stateBinding}.${state.name} = ${buildBooleanExpression(state.value, ctx)};`,
      );
      continue;
    }

    if (isStringStateBinding(state)) {
      lines.push(`${ctx.stateBinding}.${state.name} = ${buildStringExpression(state.value, ctx)};`);
    }
  }

  return lines.join("\n");
}
