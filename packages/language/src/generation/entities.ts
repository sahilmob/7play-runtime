import { generateSystems } from "./systems";
import { GenerationCtx } from "./shared";
import { generateEvents } from "./events";
import { generateComponents } from "./components";

export const generateRootEntity = (ctx: GenerationCtx) => {
  return generateEntity(ctx, true);
};

export const generateEntity = (ctx: GenerationCtx, root: boolean): string => {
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
    systemsSrc,
    eventsSrc,
    childrenSrc,
  ]
    .filter(Boolean)
    .join("\n");
};
