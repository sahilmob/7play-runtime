import {
  isModelComponent,
  isPos3DComponent,
  isRotate3DComponent,
  isScale3DComponent,
  isVisibleComponent,
  type Component,
  type Entity,
} from "@/generated/ast";
import { stringify, toIdentifier } from "@/lib/helpers";
import {
  buildBooleanExpression,
  buildScalarExpression,
  buildVec3Axes,
  buildVec3Expression,
} from "./expressions";
import type { ThreeJsGenerationCtx } from "./shared";

export function buildEntityObject(_entity: Entity, ctx: ThreeJsGenerationCtx): string {
  const model = ctx.loweredEntity?.model?.sources[0];
  if (!model) {
    return `new Group()`;
  }
  return `__modelAssets[${stringify(toIdentifier(model.model.$refText))}].scene.clone()`;
}

export function generateComponent(
  binding: string,
  component: Component,
  ctx: ThreeJsGenerationCtx,
): string {
  if (isModelComponent(component)) {
    return "";
  }
  if (isPos3DComponent(component)) {
    return `__object3D(${binding}).position.copy(${buildVec3Expression(component.pos, ctx)});`;
  }
  if (isRotate3DComponent(component)) {
    return `__object3D(${binding}).quaternion.setFromEuler(new Euler(${buildVec3Axes(component.rotation, ctx)}));`;
  }
  if (isScale3DComponent(component)) {
    return component.scalar
      ? `__object3D(${binding}).scale.setScalar(${buildScalarExpression(component.scalar, ctx)});`
      : `__object3D(${binding}).scale.copy(${buildVec3Expression(component.vec3!, ctx)});`;
  }
  if (isVisibleComponent(component)) return "";
  return "";
}

export function buildVisibleComponentUpdateBody(
  binding: string,
  component: Component,
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (!isVisibleComponent(component)) {
    return undefined;
  }

  return `RuntimeFlags.visible[${binding}] = ${buildBooleanExpression(component.visible, ctx)} ? 1 : 0;`;
}
