import { generateComponents } from "@/generation/backends/kaplay/components";
import { generateEvents } from "@/generation/backends/kaplay/events";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { generateSystems } from "@/generation/backends/kaplay/systems";

export const generateRootEntity = (ctx: KaplayGenerationCtx) => {
  return generateEntity(ctx, true);
};

export const generateEntity = (ctx: KaplayGenerationCtx, root: boolean): string => {
  const binding = ctx.entity.name;
  const childrenSrc = (ctx.entity.children ?? [])
    .map((child) =>
      generateEntity(
        {
          rootBinding: ctx.rootBinding,
          entity: child,
          parentBinding: binding,
        },
        false,
      ),
    )
    .join("\n");
  const systemsSrc = generateSystems(ctx);
  const eventsSrc = generateEvents(ctx);

  return [
    !root &&
      `const ${binding} = ${ctx.parentBinding}.add([${generateComponents(ctx.entity.components, ctx)}]);`,
    eventsSrc,
    systemsSrc,
    childrenSrc,
  ]
    .filter(Boolean)
    .join("\n");
};
