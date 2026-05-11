import { generateComponents } from "@/generation/backends/kaplay/components";
import {
  buildBooleanExpression,
  buildExpression,
  buildScalarExpression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { generateEvents } from "@/generation/backends/kaplay/events";
import { getStateBinding, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  generateDeclarationSystems,
  generateExecutableSystems,
} from "@/generation/backends/kaplay/systems";
import { isBooleanStateBinding, isScalarStateBinding, isStringStateBinding } from "@/generated/ast";

export const generateRootEntity = (ctx: KaplayGenerationCtx) => {
  const declarationPhase = generateEntityDeclarationPhase(ctx, true);
  const executionPhase = generateEntityExecutionPhase(ctx);

  return [declarationPhase, executionPhase].filter(Boolean).join("\n");
};

export const generateEntity = (ctx: KaplayGenerationCtx, root: boolean): string => {
  const declarationPhase = generateEntityDeclarationPhase(ctx, root);
  const executionPhase = generateEntityExecutionPhase(ctx);

  return [declarationPhase, executionPhase].filter(Boolean).join("\n");
};

function generateEntityDeclarationPhase(ctx: KaplayGenerationCtx, root: boolean): string {
  const childrenDeclarations = (ctx.entity.children ?? [])
    .map((child) => generateEntityDeclarationPhase(createChildContext(ctx, child), false))
    .join("\n");
  const eventsSrc = generateEvents(ctx);
  const declarationSystemsSrc = generateDeclarationSystems(ctx);
  const stateSrc = generateStateBinding(ctx);

  return [
    stateSrc,
    !root && generateEntityBinding(ctx),
    eventsSrc,
    declarationSystemsSrc,
    childrenDeclarations,
  ]
    .filter(Boolean)
    .join("\n");
}

function generateEntityExecutionPhase(ctx: KaplayGenerationCtx): string {
  const systemsSrc = generateExecutableSystems(ctx);
  const childExecutions = (ctx.entity.children ?? [])
    .map((child) => generateEntityExecutionPhase(createChildContext(ctx, child)))
    .join("\n");

  return [systemsSrc, childExecutions].filter(Boolean).join("\n");
}

function createChildContext(
  ctx: KaplayGenerationCtx,
  child: KaplayGenerationCtx["entity"],
): KaplayGenerationCtx {
  return {
    entity: child,
    parentBinding: ctx.entity.name ?? ctx.parentBinding,
    stateBinding: getStateBinding(child),
  };
}

function generateEntityBinding(ctx: KaplayGenerationCtx): string {
  if (!ctx.entity.name) {
    throw new Error("Child entity must have a name.");
  }

  return `const ${ctx.entity.name} = ${ctx.parentBinding}.add([${generateComponents(ctx.entity.components, ctx)}]);`;
}

function generateStateBinding(ctx: KaplayGenerationCtx): string {
  if ((ctx.entity.states?.length ?? 0) === 0) {
    return "";
  }

  const stateBinding = ctx.stateBinding ?? getStateBinding(ctx.entity);
  const lines = [`const ${stateBinding} = {};`];

  const initializers = withGenerationBindings(ctx.localBindings, stateBinding, () =>
    (ctx.entity.states ?? []).flatMap((state) => {
      if (isScalarStateBinding(state)) {
        return [`${stateBinding}.${state.name} = ${buildScalarExpression(state.value)}`];
      }

      if (isBooleanStateBinding(state)) {
        return [`${stateBinding}.${state.name} = ${buildBooleanExpression(state.value)}`];
      }

      if (isStringStateBinding(state)) {
        return [`${stateBinding}.${state.name} = ${buildExpression(state.value)}`];
      }

      return [];
    }),
  );

  return [...lines, ...initializers].join("\n");
}
