import { generateSystems } from "./systems.js";
import { GenerationCtx } from "./shared.js";
import { generateEvents } from "./events.js";
import { generateComponents } from "./components.js";

export const generateRootEntity = (ctx: GenerationCtx) => {
  return generateEntity(ctx);
};

export const generateEntity = (ctx: GenerationCtx): string => {
  const binding = ctx.entity.name;
  const childrenSrc = (ctx.entity.children ?? [])
    .map((child) =>
      generateEntity({
        rootBinding: ctx.rootBinding,
        entity: child,
        parentBinding: binding,
      }),
    )
    .join("\n");
  const systemsSrc = generateSystems(ctx);
  const eventsSrc = generateEvents(ctx);

  return [
    `const ${binding} = ${ctx.parentBinding}.add([${generateComponents(ctx.entity.components, ctx)}]);`,
    childrenSrc,
    systemsSrc,
    eventsSrc,
  ]
    .filter(Boolean)
    .join("\n");
};
