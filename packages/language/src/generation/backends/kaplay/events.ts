import { generateSystem } from "@/generation/backends/kaplay/systems";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { isKeyPressEvent, type System } from "@/generated/ast";
import { stringify } from "@/lib/helpers";

export function generateEvents(ctx: KaplayGenerationCtx) {
  return ctx.entity.events
    ?.map((event) => {
      if (isKeyPressEvent(event)) {
        return `const ${event.name} = ${ctx.entity.name}.onKeyPress(${stringify(event.key)}, () => {
             ${generateCallbacks(event.callbacks, ctx)}
         });`;
      }
    })
    .join(";\n");
}

function generateCallbacks(callbacks: System[], ctx: KaplayGenerationCtx) {
  return callbacks.map((callback) => generateSystem(callback, ctx)).join("\n");
}
