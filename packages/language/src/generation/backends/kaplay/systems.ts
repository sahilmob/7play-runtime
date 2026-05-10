import { buildExpression } from "@/generation/backends/kaplay/expressions";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { isDebugLogSystem, type System } from "@/generated/ast";

export const generateSystems = (ctx: KaplayGenerationCtx) => {
  return ctx.entity.systems.map((system) => generateSystem(system, ctx)).join(";\n");
};

export const generateSystem = (system: System, ctx: KaplayGenerationCtx): string => {
  if (isDebugLogSystem(system)) {
    return `${ctx.rootBinding}.debug.log(${system.args.map(buildExpression).join(",")});`;
  }

  throw new Error(`Unknown system type: ${(system as { type?: string }).type}`);
};
