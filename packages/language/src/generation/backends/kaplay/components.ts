import {
  isAnchorComponent,
  isCircleComponent,
  isDirComponent,
  isHexColorComponent,
  isOpacityComponent,
  isOutlineColorOption,
  isOutlineComponent,
  isOutlineOpacityOption,
  isPolygonComponent,
  isPosComponent,
  isRectComponent,
  isRgbColorComponent,
  isRotateComponent,
  isScaleScalarComponent,
  isScaleVec2Component,
  isSpeedComponent,
  isSpriteComponent,
  isTextComponent,
  isVelocityComponent,
  type Component,
  type Vec2Expr,
} from "@/generated/ast";
import type { KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  buildScalarExpression,
  buildTextExpression,
  buildVec2Expression,
  withRootBinding,
} from "@/generation/backends/kaplay/expressions";
import { stringify } from "@/lib/helpers";

export const generateComponents = (components: Component[], ctx: KaplayGenerationCtx): string => {
  return withRootBinding(ctx.rootBinding, () =>
    (components || [])
      .map((component: Component) => {
        if (isAnchorComponent(component)) {
          return `${ctx.rootBinding}.anchor(${stringify(component.anchor)})`;
        } else if (isCircleComponent(component)) {
          return `${ctx.rootBinding}.circle(${buildScalarExpression(component.radius)})`;
        } else if (isDirComponent(component)) {
          return `{ dir: ${buildVec2(component.dir, ctx)} }`;
        } else if (isHexColorComponent(component)) {
          return `${ctx.rootBinding}.color(${stringify(component.hex)})`;
        } else if (isOpacityComponent(component)) {
          return `${ctx.rootBinding}.opacity(${buildScalarExpression(component.opacity)})`;
        } else if (isOutlineComponent(component)) {
          const args = [buildScalarExpression(component.width)];
          const options = component.options ?? [];
          const color = options.find(isOutlineColorOption);
          const opacity = options.find(isOutlineOpacityOption);
          if (color !== undefined) {
            args.push(stringify(color.color));
          }
          if (opacity !== undefined) {
            args.push(buildScalarExpression(opacity.opacity));
          }
          return `${ctx.rootBinding}.outline(${args.join(", ")})`;
        } else if (isPolygonComponent(component)) {
          return `${ctx.rootBinding}.polygon([${component.vertices
            .map((vertex) => buildVec2(vertex, ctx))
            .join(", ")}])`;
        } else if (isPosComponent(component)) {
          return `${ctx.rootBinding}.pos(${buildVec2(component.pos, ctx)})`;
        } else if (isRectComponent(component)) {
          return `${ctx.rootBinding}.rect(${buildScalarExpression(component.width)}, ${buildScalarExpression(component.height)})`;
        } else if (isRgbColorComponent(component)) {
          return `${ctx.rootBinding}.color(${buildScalarExpression(component.r)}, ${buildScalarExpression(component.g)}, ${buildScalarExpression(component.b)})`;
        } else if (isRotateComponent(component)) {
          return `${ctx.rootBinding}.rotate(${buildScalarExpression(component.angle)})`;
        } else if (isScaleScalarComponent(component)) {
          return `${ctx.rootBinding}.scale(${buildScalarExpression(component.scale)})`;
        } else if (isScaleVec2Component(component)) {
          return `${ctx.rootBinding}.scale(${buildVec2(component.scale, ctx)})`;
        } else if (isSpeedComponent(component)) {
          return `{ speed: ${buildScalarExpression(component.speed)} }`;
        } else if (isSpriteComponent(component)) {
          return `${ctx.rootBinding}.sprite(${stringify(component.spriteRef.ref?.name)})`;
        } else if (isTextComponent(component)) {
          return `${ctx.rootBinding}.text(${buildTextExpression(component.content)})`;
        } else if (isVelocityComponent(component)) {
          return `{ velocity: ${buildVec2(component.velocity, ctx)} }`;
        }
      })
      .join(", "),
  );
};

function buildVec2(value: Vec2Expr, ctx: KaplayGenerationCtx): string {
  return buildVec2Expression(value, ctx.rootBinding);
}
