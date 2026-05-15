import {
  generateComponents,
  generateVisibilitySync,
  getVisibleComponent,
} from "@/generation/backends/kaplay/components";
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
import { indentBlock } from "@/generation/utils";
import { isBooleanStateBinding, isScalarStateBinding, isStringStateBinding } from "@/generated/ast";
import { lower2DEntity } from "@/two-d/lowering/analysis";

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
  const childDeclarations: string[] = [];
  for (const child of ctx.entity.children ?? []) {
    childDeclarations.push(generateEntityDeclarationPhase(createChildContext(ctx, child), false));
  }
  const eventsSrc = generateEvents(ctx);
  const declarationSystemsSrc = generateDeclarationSystems(ctx);
  const stateSrc = generateStateBinding(ctx);
  const visibilityInit = generateVisibilityInit(ctx, root);

  return [
    stateSrc,
    !root && generateEntityBinding(ctx),
    visibilityInit,
    eventsSrc,
    declarationSystemsSrc,
    childDeclarations.join("\n"),
  ]
    .filter(Boolean)
    .join("\n");
}

function generateEntityExecutionPhase(ctx: KaplayGenerationCtx): string {
  const systemsSrc = generateExecutableSystems(ctx);
  const visibilitySync = generateReactiveVisibilitySync(ctx);
  const childExecutions: string[] = [];
  for (const child of ctx.entity.children ?? []) {
    childExecutions.push(generateEntityExecutionPhase(createChildContext(ctx, child)));
  }

  return [systemsSrc, visibilitySync, childExecutions.join("\n")].filter(Boolean).join("\n");
}

function createChildContext(
  ctx: KaplayGenerationCtx,
  child: KaplayGenerationCtx["entity"],
): KaplayGenerationCtx {
  return {
    entity: child,
    loweredEntity: ctx.loweredProgram?.entities.get(child) ?? lower2DEntity(child),
    loweredProgram: ctx.loweredProgram,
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

function generateVisibilityInit(ctx: KaplayGenerationCtx, root: boolean): string {
  if (root || !ctx.entity.name) {
    return "";
  }

  return generateVisibilitySync(ctx.entity.components, ctx.entity.name, ctx);
}

function generateReactiveVisibilitySync(ctx: KaplayGenerationCtx): string {
  const entityBinding = ctx.entity.name;
  if (!entityBinding || getVisibleComponent(ctx.entity.components) === undefined) {
    return "";
  }

  const sync = generateVisibilitySync(ctx.entity.components, entityBinding, ctx);
  if (!sync) {
    return "";
  }

  return `${entityBinding}.onUpdate(() => {\n${indentBlock(sync)}\n})`;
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
