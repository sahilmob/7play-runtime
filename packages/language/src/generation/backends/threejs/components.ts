import {
  isAddScalarExpr,
  isBuiltinScalar,
  isDivScalarExpr,
  isGenericRefExpr,
  isJoystickComponent,
  isLocalScalarRefExpr,
  isModelComponent,
  isMulScalarExpr,
  isNumberLiteralExpr,
  isPos3DComponent,
  isRotate3DComponent,
  isScale3DComponent,
  isSubScalarExpr,
  isVec3LiteralExpr,
  isVisibleComponent,
  type Component,
  type Entity,
  type ScalarExpr,
  type Vec3Expr,
} from "@/generated/ast";
import { stringify, toIdentifier } from "@/lib/helpers";
import { buildBooleanExpression, buildScalarExpression, buildVec3Axis } from "./expressions";
import type { ThreeJsGenerationCtx } from "./shared";

export function buildEntityObject(_entity: Entity, _ctx: ThreeJsGenerationCtx): string {
  return `new Group()`;
}

export function generateComponent(
  binding: string,
  component: Component,
  ctx: ThreeJsGenerationCtx,
): string {
  if (isModelComponent(component)) {
    return `modelRefLabels[${binding}] = ${stringify(toIdentifier(component.model.$refText))};\naddComponent(world, ModelRef, ${binding});`;
  }
  if (isPos3DComponent(component)) {
    return `Position.x[${binding}] = ${buildVec3Axis(component.pos, "x", ctx)};\nPosition.y[${binding}] = ${buildVec3Axis(component.pos, "y", ctx)};\nPosition.z[${binding}] = ${buildVec3Axis(component.pos, "z", ctx)};`;
  }
  if (isRotate3DComponent(component)) {
    return `Rotation.x[${binding}] = ${buildVec3Axis(component.rotation, "x", ctx)};\nRotation.y[${binding}] = ${buildVec3Axis(component.rotation, "y", ctx)};\nRotation.z[${binding}] = ${buildVec3Axis(component.rotation, "z", ctx)};`;
  }
  if (isScale3DComponent(component)) {
    return component.scalar
      ? `Scale.x[${binding}] = ${buildScalarExpression(component.scalar, ctx)};\nScale.y[${binding}] = ${buildScalarExpression(component.scalar, ctx)};\nScale.z[${binding}] = ${buildScalarExpression(component.scalar, ctx)};`
      : `Scale.x[${binding}] = ${buildVec3Axis(component.vec3!, "x", ctx)};\nScale.y[${binding}] = ${buildVec3Axis(component.vec3!, "y", ctx)};\nScale.z[${binding}] = ${buildVec3Axis(component.vec3!, "z", ctx)};`;
  }
  if (isVisibleComponent(component)) return "";
  if (isJoystickComponent(component)) {
    const lines = [
      `addComponent(world, JoystickControl, ${binding});`,
      `addComponent(world, JoystickState, ${binding});`,
    ];
    lines.push(
      `JoystickControl.speed[${binding}] = ${buildScalarExpression(component.speed, ctx)};`,
    );
    return lines.join("\n");
  }
  return "";
}

export function buildDynamicComponentUpdateBody(
  binding: string,
  component: Component,
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (isPos3DComponent(component) && isDynamicVec3Expression(component.pos)) {
    return `Position.x[${binding}] = ${buildVec3Axis(component.pos, "x", ctx)};\nPosition.y[${binding}] = ${buildVec3Axis(component.pos, "y", ctx)};\nPosition.z[${binding}] = ${buildVec3Axis(component.pos, "z", ctx)};`;
  }

  if (isRotate3DComponent(component) && isDynamicVec3Expression(component.rotation)) {
    return `Rotation.x[${binding}] = ${buildVec3Axis(component.rotation, "x", ctx)};\nRotation.y[${binding}] = ${buildVec3Axis(component.rotation, "y", ctx)};\nRotation.z[${binding}] = ${buildVec3Axis(component.rotation, "z", ctx)};`;
  }

  if (isScale3DComponent(component)) {
    if (component.scalar !== undefined && isDynamicScalarExpression(component.scalar)) {
      return `Scale.x[${binding}] = ${buildScalarExpression(component.scalar, ctx)};\nScale.y[${binding}] = ${buildScalarExpression(component.scalar, ctx)};\nScale.z[${binding}] = ${buildScalarExpression(component.scalar, ctx)};`;
    }

    if (component.vec3 && isDynamicVec3Expression(component.vec3)) {
      return `Scale.x[${binding}] = ${buildVec3Axis(component.vec3, "x", ctx)};\nScale.y[${binding}] = ${buildVec3Axis(component.vec3, "y", ctx)};\nScale.z[${binding}] = ${buildVec3Axis(component.vec3, "z", ctx)};`;
    }
  }

  if (!isVisibleComponent(component)) {
    return undefined;
  }

  return `RuntimeFlags.visible[${binding}] = ${buildBooleanExpression(component.visible, ctx)} ? 1 : 0;`;
}

function isDynamicVec3Expression(expr: Vec3Expr): boolean {
  if (!isVec3LiteralExpr(expr)) {
    return true;
  }

  return (
    isDynamicScalarExpression(expr.x) ||
    isDynamicScalarExpression(expr.y) ||
    isDynamicScalarExpression(expr.z)
  );
}

function isDynamicScalarExpression(expr: ScalarExpr): boolean {
  if (isNumberLiteralExpr(expr)) {
    return false;
  }
  if (isBuiltinScalar(expr) || isGenericRefExpr(expr) || isLocalScalarRefExpr(expr)) {
    return true;
  }
  if (
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr)
  ) {
    return isDynamicScalarExpression(expr.left) || isDynamicScalarExpression(expr.right);
  }
  return true;
}
