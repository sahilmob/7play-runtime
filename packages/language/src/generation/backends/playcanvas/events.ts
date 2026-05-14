import { generateSystemBlock } from "@/generation/backends/playcanvas/systems";
import {
  APP_BINDING,
  CANVAS_BINDING,
  ROOT_BINDING,
  type PlayCanvasGenerationCtx,
  getEntityBinding,
} from "@/generation/backends/playcanvas/shared";
import { indentBlock } from "@/generation/utils";
import { isTouchStart3DEvent, isUpdate3DEvent } from "@/generated/ast";

export function generateEvents(ctx: PlayCanvasGenerationCtx): string {
  const results = ctx.entity.events
    .map((event): string => {
      if (isTouchStart3DEvent(event)) {
        const eventSource = generateSystemBlock(event.callbacks, {
          ...ctx,
          localBindings: new Map(ctx.localBindings),
        });
        const entityBinding = getEntityBinding(ctx.entity);
        if (entityBinding !== ROOT_BINDING) {
          ctx.helperRegistry.add("touch-raycast");
        }
        const gatedBody =
          entityBinding === ROOT_BINDING
            ? eventSource
            : `if (!__eventRaycastHitsEntity(__event, ${entityBinding})) {\n  return;\n}\n${eventSource}`;
        return `${CANVAS_BINDING}.addEventListener("pointerdown", (__event) => {\n${indentBlock(gatedBody)}\n})`;
      }

      if (isUpdate3DEvent(event)) {
        const eventSource = generateSystemBlock(event.callbacks, {
          ...ctx,
          localBindings: new Map(ctx.localBindings),
        });
        return `${APP_BINDING}.on("update", () => {\n${indentBlock(eventSource)}\n})`;
      }

      return "";
    })
    .filter(Boolean);

  return results.join(";\n");
}
