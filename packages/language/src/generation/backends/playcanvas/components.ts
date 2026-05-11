import {
  isModelComponent,
  isPos3DComponent,
  isRotate3DComponent,
  isScale3DComponent,
  type Component,
} from "@/generated/ast";
import {
  MODEL_ASSET_BINDING,
  type PlayCanvasGenerationCtx,
  getEntityBinding,
} from "@/generation/backends/playcanvas/shared";
import {
  buildScalarExpression,
  buildVec3Expression,
} from "@/generation/backends/playcanvas/expressions";
import { stringify } from "@/lib/helpers";

export function generateComponents(
  components: readonly Component[],
  ctx: PlayCanvasGenerationCtx,
): string {
  const entityBinding = getEntityBinding(ctx.entity);

  return components
    .map((component) => {
      if (isModelComponent(component)) {
        const modelName = stringify(component.model.$refText);
        return [
          `{`,
          `  const __instance = ${MODEL_ASSET_BINDING}[${modelName}]?.resource.instantiateRenderEntity();`,
          `  if (__instance) ${entityBinding}.addChild(__instance);`,
          `}`,
        ].join("\n");
      }

      if (isPos3DComponent(component)) {
        return `${entityBinding}.setLocalPosition(${buildVec3Expression(component.pos, ctx)})`;
      }

      if (isRotate3DComponent(component)) {
        return `${entityBinding}.setLocalEulerAngles(${buildVec3Expression(component.rotation, ctx)})`;
      }

      if (isScale3DComponent(component)) {
        return component.scalar
          ? `${entityBinding}.setLocalScale(${buildScalarExpression(component.scalar, ctx)}, ${buildScalarExpression(component.scalar, ctx)}, ${buildScalarExpression(component.scalar, ctx)})`
          : `${entityBinding}.setLocalScale(${buildVec3Expression(component.vec3!, ctx)})`;
      }

      return "";
    })
    .filter(Boolean)
    .join(";\n");
}
