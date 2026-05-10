import { stringify } from "@/lib/helpers";
import { generateSystem } from "@/generation/systems";
import { isKeyPressEvent, System } from "@/generated/ast";
import { GenerationCtx } from "./shared";

export function generateEvents(ctx: GenerationCtx) {
  return ctx.entity.events
    ?.map((e) => {
      if (isKeyPressEvent(e)) {
        return `const ${e.name} = ${ctx.entity.name}.onKeyPress(${stringify(e.key)}, () => {
             ${generateCallbacks(e.callbacks, ctx)}
         });`;
      }
      // switch (e.type) {
      //   case "onKeyPress":
      //     return `const ${binding} = ${parentBinding}.onKeyPress(${stringify(e.key)}, () => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      //   case "onKeyDown":
      //     return `const ${binding} = ${parentBinding}.onKeyDown(${stringify(e.key)}, () => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      //   case "onKeyPressRepeat":
      //     return `const ${binding} = ${parentBinding}.onKeyPressRepeat(${stringify(e.key)}, () => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      //   case "onTouchStart":
      //     return `const ${binding} = ${parentBinding}.onTouchStart(() => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      //   case "onDraw":
      //     return `const ${binding} = ${parentBinding}.onDraw(() => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      //   case "onUpdate":
      //     return `const ${binding} = ${parentBinding}.onUpdate(() => {
      //       ${generateCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
      //   })`;
      // }
    })
    .join(";\n");
}

function generateCallbacks(callbacks: System[], ctx: GenerationCtx) {
  return callbacks.map((c) => generateSystem(c, ctx)).join("\n");
}
