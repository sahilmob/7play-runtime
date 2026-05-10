import { generateComponents } from "@/generation/backends/kaplay/components";
import { generateEvents } from "@/generation/backends/kaplay/events";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  generateDeclarationSystems,
  generateExecutableSystems,
} from "@/generation/backends/kaplay/systems";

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

  return [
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
    rootBinding: ctx.rootBinding,
    entity: child,
    parentBinding: ctx.entity.name ?? ctx.rootBinding,
  };
}

function generateEntityBinding(ctx: KaplayGenerationCtx): string {
  if (!ctx.entity.name) {
    throw new Error("Child entity must have a name.");
  }

  return `const ${ctx.entity.name} = ${ctx.parentBinding}.add([${generateComponents(ctx.entity.components, ctx)}]);`;
}
