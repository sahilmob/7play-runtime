import {
  Component,
  isDirComponent,
  isAnchorComponent,
  isSpriteComponent,
} from "@/generated/ast.js";
import { stringify } from "@/lib/helpers.js";
import { GenerationCtx } from "@/generation/shared.js";

export const generateComponents = (components: Component[], ctx: GenerationCtx): string => {
  return (components || [])
    ?.map((c: Component) => {
      if (isAnchorComponent(c)) {
        return `${ctx.rootBinding}.anchor(${stringify(c.anchor)})`;
      } else if (isDirComponent(c)) {
        return `{ dir: ${ctx.rootBinding}.vec2(${c.x}, ${c.y}) }`;
      } else if (isSpriteComponent(c)) {
        return `${ctx.rootBinding}.sprite(${stringify(stringify(c.spriteRef.ref?.name))}`;
      }
      // switch (c.type) {
      //   case "anchor":
      //     return `${root}.anchor(${stringify(c.anchor)})`;
      //   case "dir":
      //     return `{ dir: ${root}.vec2(${c.dir.x}, ${c.dir.y}) }`;
      //   case "pos":
      //     return `${root}.pos(${buildExpression("vec2", c.pos as Vec2ExprInput, expressionContext)})`;
      //   case "rotate":
      //     return `${root}.rotate(${c.angle})`;
      //   case "scale":
      //     return typeof c.scale === "number"
      //       ? `${root}.scale(${c.scale})`
      //       : `${root}.scale(${c.scale.x}, ${c.scale.y})`;
      //   case "speed":
      //     return `{ speed: ${c.speed} }`;
      //   case "sprite":
      //     return `${root}.sprite(${stringify(bindings.get(getSpriteBindingKey(c.spriteId)))})`;
      //   case "velocity":
      //     return `{ velocity: ${root}.vec2(${c.velocity.x}, ${c.velocity.y}) }`;
      //   case "hex-color":
      //     return `${root}.color(${stringify(c.hex)})`;
      //   case "rgb-color":
      //     return `${root}.color(${c.r}, ${c.g}, ${c.b})`;
      //   case "opacity":
      //     return `${root}.opacity(${c.opacity})`;
      //   case "outline":
      //     const args = [String(c.width)];
      //     if (c.color !== undefined) args.push(stringify(c.color));
      //     if (c.opacity !== undefined) args.push(String(c.opacity));
      //     return `${root}.outline(${args.join(", ")})`;
      //   case "polygon":
      //     return `${root}.polygon([${c.vertices.map((v) => `${root}.vec2(${v.x}, ${v.y})`).join(", ")}])`;
      //   case "circle":
      //     return `${root}.circle(${c.radius})`;
      //   case "rect":
      //     return `${root}.rect(${c.width}, ${c.height})`;
      //   case "text":
      //     return `${root}.text(${buildExpression("string", (c.content ?? "") as StringExprInput, expressionContext)}, ${kvStr(c, ["content"])})`;
      // }
    })
    .join(", ");
};
