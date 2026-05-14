import {
  isAreaComponent,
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
  isScaleComponent,
  isSpeedComponent,
  isSpriteComponent,
  isTextComponent,
  isVelocityComponent,
  isVisibleComponent,
  type Component,
  type Vec2Expr,
  type VisibleComponent,
} from "@/generated/ast";
import { ROOT_BINDING, type KaplayGenerationCtx } from "@/generation/backends/kaplay/shared";
import {
  buildBooleanExpression,
  buildScalarExpression,
  buildTextExpression,
  buildVec2Expression,
  withGenerationBindings,
} from "@/generation/backends/kaplay/expressions";
import { stringify } from "@/lib/helpers";
export const generateComponents = (components: Component[], ctx: KaplayGenerationCtx): string => {
  return withGenerationBindings(ctx.localBindings, ctx.stateBinding, () => {
    const generated = (components || [])
      .map((component: Component) => {
        if (isAnchorComponent(component)) {
          return `${ROOT_BINDING}.anchor(${stringify(component.anchor)})`;
        } else if (isAreaComponent(component)) {
          return `${ROOT_BINDING}.area()`;
        } else if (isCircleComponent(component)) {
          return `${ROOT_BINDING}.circle(${buildScalarExpression(component.radius)})`;
        } else if (isDirComponent(component)) {
          return `{ dir: ${buildVec2(component.dir, ctx)} }`;
        } else if (isHexColorComponent(component)) {
          return `${ROOT_BINDING}.color(${stringify(component.hex)})`;
        } else if (isOpacityComponent(component)) {
          return `${ROOT_BINDING}.opacity(${buildScalarExpression(component.opacity)})`;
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
          return `${ROOT_BINDING}.outline(${args.join(", ")})`;
        } else if (isPolygonComponent(component)) {
          return `${ROOT_BINDING}.polygon([${component.vertices
            .map((vertex) => buildVec2(vertex, ctx))
            .join(", ")}])`;
        } else if (isPosComponent(component)) {
          return `${ROOT_BINDING}.pos(${buildVec2(component.pos, ctx)})`;
        } else if (isRectComponent(component)) {
          return `${ROOT_BINDING}.rect(${buildScalarExpression(component.width)}, ${buildScalarExpression(component.height)})`;
        } else if (isRgbColorComponent(component)) {
          return `${ROOT_BINDING}.color(${buildScalarExpression(component.r)}, ${buildScalarExpression(component.g)}, ${buildScalarExpression(component.b)})`;
        } else if (isRotateComponent(component)) {
          return `${ROOT_BINDING}.rotate(${buildScalarExpression(component.angle)})`;
        } else if (isScaleComponent(component)) {
          return `${ROOT_BINDING}.scale(${component.scalar ? buildScalarExpression(component.scalar) : buildVec2(component.vec2!, ctx)})`;
        } else if (isSpeedComponent(component)) {
          return `{ speed: ${buildScalarExpression(component.speed)} }`;
        } else if (isSpriteComponent(component)) {
          return `${ROOT_BINDING}.sprite(${stringify(component.spriteRef.ref?.name)})`;
        } else if (isTextComponent(component)) {
          return `${ROOT_BINDING}.text(${buildTextExpression(component.content)})`;
        } else if (isVisibleComponent(component)) {
          return "";
        } else if (isVelocityComponent(component)) {
          return `{ velocity: ${buildVec2(component.velocity, ctx)} }`;
        }
      })
      .filter((value): value is string => Boolean(value));

    return generated.join(", ");
  });
};

function buildVec2(value: Vec2Expr, ctx: KaplayGenerationCtx): string {
  void ctx;
  return buildVec2Expression(value, ROOT_BINDING);
}

export function getVisibleComponent(
  components: readonly Component[],
): VisibleComponent | undefined {
  return components.find(isVisibleComponent);
}

export function generateVisibilitySync(
  components: readonly Component[],
  entityBinding: string,
  ctx: KaplayGenerationCtx,
): string {
  const visible = getVisibleComponent(components);
  if (!visible) {
    return "";
  }

  return withGenerationBindings(
    ctx.localBindings,
    ctx.stateBinding,
    () => `${entityBinding}.hidden = !(${buildBooleanExpression(visible.visible)})`,
  );
}
