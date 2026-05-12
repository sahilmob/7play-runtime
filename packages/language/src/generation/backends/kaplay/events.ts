import { generateSystem } from "@/generation/backends/kaplay/systems";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  isDrawEvent,
  isKeyDownEvent,
  isKeyPressEvent,
  isKeyPressRepeatEvent,
  isTouchStartEvent,
  isUpdateEvent,
  type Statement,
} from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export function generateEvents(ctx: KaplayGenerationCtx) {
  return ctx.entity.events
    ?.map((event) => {
      if (isKeyPressEvent(event)) {
        return buildEventHandler(
          ctx,
          event.name,
          "onKeyPress",
          [stringify(event.key)],
          event.callbacks,
        );
      } else if (isKeyDownEvent(event)) {
        return buildEventHandler(
          ctx,
          event.name,
          "onKeyDown",
          [stringify(event.key)],
          event.callbacks,
        );
      } else if (isKeyPressRepeatEvent(event)) {
        return buildEventHandler(
          ctx,
          event.name,
          "onKeyPressRepeat",
          [stringify(event.key)],
          event.callbacks,
        );
      } else if (isTouchStartEvent(event)) {
        return buildEventHandler(ctx, event.name, "onTouchStart", [], event.callbacks);
      } else if (isDrawEvent(event)) {
        return buildEventHandler(ctx, event.name, "onDraw", [], event.callbacks);
      } else if (isUpdateEvent(event)) {
        return buildEventHandler(ctx, event.name, "onUpdate", [], event.callbacks);
      }
    })
    .join("\n");
}

function buildEventHandler(
  ctx: KaplayGenerationCtx,
  name: string,
  methodName: string,
  args: string[],
  callbacks: Statement[],
) {
  const callArgs = args.length > 0 ? `${args.join(", ")}, ` : "";
  const entityBinding = ctx.entity.name ?? ctx.parentBinding;
  const hiddenGuard =
    methodName === "onTouchStart" && ctx.entity.name
      ? `if (${entityBinding}.hidden) {\n${indentBlock("return;")}\n}\n`
      : "";

  return `const ${name} = ${entityBinding}.${methodName}(${callArgs}() => {
             ${hiddenGuard}${generateCallbacks(callbacks, ctx)}
         });`;
}

function generateCallbacks(callbacks: Statement[], ctx: KaplayGenerationCtx) {
  return callbacks.map((callback) => generateSystem(callback, ctx)).join("\n");
}

function indentBlock(source: string): string {
  return source
    .split("\n")
    .map((line) => (line.length > 0 ? `  ${line}` : line))
    .join("\n");
}
