import { generateSystemBlock } from "@/generation/backends/playcanvas/systems";
import {
  CANVAS_BINDING,
  APP_BINDING,
  ROOT_BINDING,
  type PlayCanvasGenerationCtx,
  getEntityBinding,
} from "@/generation/backends/playcanvas/shared";
import { isTouchStart3DEvent, isUpdate3DEvent } from "@/generated/ast";

export function generateEvents(ctx: PlayCanvasGenerationCtx): string {
  return ctx.entity.events
    .map((event) => {
      if (isTouchStart3DEvent(event)) {
        const eventBody = generateSystemBlock(event.callbacks, {
          ...ctx,
          localBindings: new Map(ctx.localBindings),
        });
        const entityBinding = getEntityBinding(ctx.entity);
        const gatedBody =
          entityBinding === ROOT_BINDING
            ? eventBody
            : `if (!__eventRaycastHitsEntity(__event, ${entityBinding})) {\n  return;\n}\n${eventBody}`;
        return `${CANVAS_BINDING}.addEventListener("pointerdown", (__event) => {\n${indentBlock(gatedBody)}\n})`;
      }

      if (isUpdate3DEvent(event)) {
        return `${APP_BINDING}.on("update", () => {\n${indentBlock(generateSystemBlock(event.callbacks, { ...ctx, localBindings: new Map(ctx.localBindings) }))}\n})`;
      }

      return "";
    })
    .filter(Boolean)
    .join(";\n");
}

function indentBlock(source: string): string {
  return source
    .split("\n")
    .map((line) => (line.length > 0 ? `  ${line}` : line))
    .join("\n");
}
