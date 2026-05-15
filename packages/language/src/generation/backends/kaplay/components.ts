import {
  type AnchorComponent,
  type CircleComponent,
  type Component,
  type DirComponent,
  type HexColorComponent,
  type OpacityComponent,
  type OutlineColorOption,
  type OutlineComponent,
  type OutlineOpacityOption,
  type PolygonComponent,
  type PosComponent,
  type RectComponent,
  type RgbColorComponent,
  type RotateComponent,
  type ScaleComponent,
  type SpeedComponent,
  type SpriteComponent,
  type TextComponent,
  type Vec2Expr,
  type VelocityComponent,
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
    const area = ctx.loweredEntity?.components.area;
    const generated = (components || [])
      .map((component: Component) => {
        if (area?.sources.includes(component)) {
          return "";
        }

        switch (component.$type) {
          case "AnchorComponent":
            return `${ROOT_BINDING}.anchor(${stringify((component as AnchorComponent).anchor)})`;
          case "CircleComponent":
            return `${ROOT_BINDING}.circle(${buildScalarExpression((component as CircleComponent).radius)})`;
          case "DirComponent":
            return `{ dir: ${buildVec2((component as DirComponent).dir, ctx)} }`;
          case "HexColorComponent":
            return `${ROOT_BINDING}.color(${stringify((component as HexColorComponent).hex)})`;
          case "OpacityComponent":
            return `${ROOT_BINDING}.opacity(${buildScalarExpression((component as OpacityComponent).opacity)})`;
          case "OutlineComponent": {
            const outlineComponent = component as OutlineComponent;
            const args = [buildScalarExpression(outlineComponent.width)];
            let color: string | undefined;
            let opacity: string | undefined;
            for (const option of outlineComponent.options ?? []) {
              switch (option.$type) {
                case "OutlineColorOption":
                  color = stringify((option as OutlineColorOption).color);
                  break;
                case "OutlineOpacityOption":
                  opacity = buildScalarExpression((option as OutlineOpacityOption).opacity);
                  break;
              }
            }
            if (color !== undefined) {
              args.push(color);
            }
            if (opacity !== undefined) {
              args.push(opacity);
            }
            return `${ROOT_BINDING}.outline(${args.join(", ")})`;
          }
          case "PolygonComponent":
            return `${ROOT_BINDING}.polygon([${(component as PolygonComponent).vertices
              .map((vertex) => buildVec2(vertex, ctx))
              .join(", ")}])`;
          case "PosComponent":
            return `${ROOT_BINDING}.pos(${buildVec2((component as PosComponent).pos, ctx)})`;
          case "RectComponent":
            return `${ROOT_BINDING}.rect(${buildScalarExpression((component as RectComponent).width)}, ${buildScalarExpression((component as RectComponent).height)})`;
          case "RgbColorComponent":
            return `${ROOT_BINDING}.color(${buildScalarExpression((component as RgbColorComponent).r)}, ${buildScalarExpression((component as RgbColorComponent).g)}, ${buildScalarExpression((component as RgbColorComponent).b)})`;
          case "RotateComponent":
            return `${ROOT_BINDING}.rotate(${buildScalarExpression((component as RotateComponent).angle)})`;
          case "ScaleComponent": {
            const scaleComponent = component as ScaleComponent;
            return `${ROOT_BINDING}.scale(${scaleComponent.scalar !== undefined ? buildScalarExpression(scaleComponent.scalar) : buildVec2(scaleComponent.vec2!, ctx)})`;
          }
          case "SpeedComponent":
            return `{ speed: ${buildScalarExpression((component as SpeedComponent).speed)} }`;
          case "SpriteComponent":
            return `${ROOT_BINDING}.sprite(${stringify((component as SpriteComponent).spriteRef.ref?.name)})`;
          case "TextComponent":
            return `${ROOT_BINDING}.text(${buildTextExpression((component as TextComponent).content)})`;
          case "VisibleComponent":
            return "";
          case "VelocityComponent":
            return `{ velocity: ${buildVec2((component as VelocityComponent).velocity, ctx)} }`;
          default:
            return "";
        }
      })
      .filter((value): value is string => Boolean(value));

    if (area) {
      generated.unshift(`${ROOT_BINDING}.area()`);
    }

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
  for (const component of components) {
    if (component.$type === "VisibleComponent") {
      return component as VisibleComponent;
    }
  }
  return undefined;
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
