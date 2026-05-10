import {
  isAnchorComponent,
  isDirComponent,
  isSpriteComponent,
  type Component,
} from "@/generated/ast";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import { stringify } from "@/lib/helpers";

export const generateComponents = (components: Component[], ctx: KaplayGenerationCtx): string => {
  return (components || [])
    .map((component: Component) => {
      if (isAnchorComponent(component)) {
        return `${ctx.rootBinding}.anchor(${stringify(component.anchor)})`;
      } else if (isDirComponent(component)) {
        return `{ dir: ${ctx.rootBinding}.vec2(${component.x}, ${component.y}) }`;
      } else if (isSpriteComponent(component)) {
        return `${ctx.rootBinding}.sprite(${stringify(component.spriteRef.ref?.name)})`;
      }
    })
    .join(", ");
};
