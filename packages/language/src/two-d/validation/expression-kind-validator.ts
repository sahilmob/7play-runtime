import type { AstNode, Properties, ValidationAcceptor } from "langium";
import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isArrowKeysMovementSystem,
  isCircleComponent,
  isConcatStringExpr,
  isConditionalStringExpr,
  isConstantVelocitySystem,
  isDetuneSoundOption,
  isDivScalarExpr,
  isDirComponent,
  isDrawRectSystem,
  isDrawTextSystem,
  isEqScalarExpr,
  isFixedStringExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isIfSystem,
  isKaboomSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isLtScalarExpr,
  isLteScalarExpr,
  isMoveBySystem,
  isMoveToSystem,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isOpacityComponent,
  isOutlineComponent,
  isOutlineOpacityOption,
  isOrBooleanExpr,
  isPlaySoundOnceSystem,
  isPolygonComponent,
  isPosComponent,
  isRectComponent,
  isRgbColorComponent,
  isRotateComponent,
  isRotateSystem,
  isScalarStateBinding,
  isScaleComponent,
  isSetSystem,
  isSettableRefExpr,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isSpeedComponent,
  isSpeedSoundOption,
  isSpinSystem,
  isStringStateBinding,
  isSubScalarExpr,
  isTextComponent,
  isVisibleComponent,
  isVec2LiteralExpr,
  isVelocityComponent,
  isVolumeSoundOption,
  isBooleanStateBinding,
  type Component,
  type StateBinding,
  type Statement,
} from "@/generated/ast";
import { resolveSoundControllerAccess } from "@/services/sound-controller-access";
import { resolveStateAccess } from "@/services/state";
import { type ExprValueKind, resolveExprType } from "@/two-d/semantics/expression-resolution";

export function validateExpressionKindsInComponent(
  component: Component,
  accept: ValidationAcceptor,
): void {
  if (isCircleComponent(component)) {
    validateScalar(component.radius, accept, component, "radius");
    return;
  }

  if (isOpacityComponent(component)) {
    validateScalar(component.opacity, accept, component, "opacity");
    return;
  }

  if (isOutlineComponent(component)) {
    validateScalar(component.width, accept, component, "width");
    for (const option of component.options ?? []) {
      if (isOutlineOpacityOption(option)) {
        validateScalar(option.opacity, accept, option, "opacity");
      }
    }
    return;
  }

  if (isPolygonComponent(component)) {
    for (const vertex of component.vertices ?? []) {
      validateVec2(vertex, accept, vertex, "x");
    }
    return;
  }

  if (isPosComponent(component)) {
    validateVec2(component.pos, accept, component, "pos");
    return;
  }

  if (isRectComponent(component)) {
    validateScalar(component.width, accept, component, "width");
    validateScalar(component.height, accept, component, "height");
    return;
  }

  if (isRgbColorComponent(component)) {
    validateScalar(component.r, accept, component, "r");
    validateScalar(component.g, accept, component, "g");
    validateScalar(component.b, accept, component, "b");
    return;
  }

  if (isRotateComponent(component)) {
    validateScalar(component.angle, accept, component, "angle");
    return;
  }

  if (isScaleComponent(component)) {
    if (component.scalar) {
      validateScalar(component.scalar, accept, component, "scalar");
    }
    if (component.vec2) {
      validateVec2(component.vec2, accept, component, "vec2");
    }
    return;
  }

  if (isSpeedComponent(component)) {
    validateScalar(component.speed, accept, component, "speed");
    return;
  }

  if (isTextComponent(component)) {
    validateString(component.content, accept, component, "content");
    return;
  }

  if (isVisibleComponent(component)) {
    validateBoolean(component.visible, accept, component, "visible");
    return;
  }

  if (isDirComponent(component)) {
    validateVec2(component.dir, accept, component, "dir");
    return;
  }

  if (isVelocityComponent(component)) {
    validateVec2(component.velocity, accept, component, "velocity");
  }
}

export function validateExpressionKindsInSystem(
  system: Statement,
  accept: ValidationAcceptor,
): void {
  if (isArrowKeysMovementSystem(system)) {
    validateScalar(system.speed, accept, system, "speed");
    return;
  }

  if (isConstantVelocitySystem(system)) {
    validateVec2(system.velocity, accept, system, "velocity");
    return;
  }

  if (isDrawRectSystem(system)) {
    validateVec2(system.pos, accept, system, "pos");
    validateScalar(system.width, accept, system, "width");
    validateScalar(system.height, accept, system, "height");
    return;
  }

  if (isDrawTextSystem(system)) {
    validateString(system.content, accept, system, "content");
    validateVec2(system.pos, accept, system, "pos");
    if (system.size !== undefined) {
      validateScalar(system.size, accept, system, "size");
    }
    return;
  }

  if (isIfSystem(system)) {
    validateBoolean(system.condition, accept, system, "condition");
    return;
  }

  if (isKaboomSystem(system)) {
    validateVec2(system.position, accept, system, "position");
    return;
  }

  if (isLetSystem(system)) {
    validateScalar(system.value, accept, system, "value");
    return;
  }

  if (isMoveBySystem(system)) {
    validateVec2(system.by, accept, system, "by");
    return;
  }

  if (isMoveToSystem(system)) {
    validateVec2(system.position, accept, system, "position");
    return;
  }

  if (isPlaySoundOnceSystem(system) || isSoundControllerSystem(system)) {
    for (const option of system.options ?? []) {
      if (isDetuneSoundOption(option)) {
        validateScalar(option.detune, accept, option, "detune");
      }
      if (isVolumeSoundOption(option)) {
        validateScalar(option.volume, accept, option, "volume");
      }
      if (isSpeedSoundOption(option)) {
        validateScalar(option.speed, accept, option, "speed");
      }
    }
    return;
  }

  if (isRotateSystem(system)) {
    validateScalar(system.by, accept, system, "by");
    return;
  }

  if (isSetSystem(system)) {
    if (isLocalAssignmentTarget(system.target)) {
      validateScalar(system.value, accept, system, "value");
      return;
    }

    if (isSettableRefExpr(system.target) && system.target.access.length === 1) {
      const stateResolution = resolveStateAccess(system.target.target.ref, system.target.access);
      if (stateResolution && stateResolution.kind !== "invalid") {
        if (stateResolution.kind === "scalar") {
          validateScalar(system.value, accept, system, "value");
        } else if (stateResolution.kind === "boolean") {
          validateBoolean(system.value, accept, system, "value");
        } else if (stateResolution.kind === "string") {
          validateString(system.value, accept, system, "value");
        }
        return;
      }

      const resolution = resolveSoundControllerAccess(system.target.access);
      if (resolution.kind === "scalar") {
        validateScalar(system.value, accept, system, "value");
      } else if (resolution.kind === "boolean") {
        validateBoolean(system.value, accept, system, "value");
      }
      return;
    }
  }

  if (isSetVolumeSystem(system)) {
    validateScalar(system.value, accept, system, "value");
    return;
  }

  if (isSpinSystem(system)) {
    validateScalar(system.speed, accept, system, "speed");
  }
}

export function validateStateBindingKinds(
  states: readonly StateBinding[] | undefined,
  accept: ValidationAcceptor,
): void {
  for (const state of states ?? []) {
    if (isScalarStateBinding(state)) {
      validateScalar(state.value, accept, state, "value");
      continue;
    }

    if (isBooleanStateBinding(state)) {
      validateBoolean(state.value, accept, state, "value");
      continue;
    }

    if (isStringStateBinding(state)) {
      validateString(state.value, accept, state, "value");
    }
  }
}

function validateScalar(
  expr: unknown,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  validateExpectedKind(expr, "scalar", accept, node, property);

  if (
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr)
  ) {
    validateScalar(expr.left, accept, expr, "left");
    validateScalar(expr.right, accept, expr, "right");
  }
}

function validateBoolean(
  expr: unknown,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  validateExpectedKind(expr, "boolean", accept, node, property);

  if (isNotBooleanExpr(expr)) {
    validateBoolean(expr.value, accept, expr, "value");
    return;
  }

  if (isAndBooleanExpr(expr) || isOrBooleanExpr(expr)) {
    validateBoolean(expr.left, accept, expr, "left");
    validateBoolean(expr.right, accept, expr, "right");
    return;
  }

  if (
    isEqScalarExpr(expr) ||
    isNeScalarExpr(expr) ||
    isGtScalarExpr(expr) ||
    isGteScalarExpr(expr) ||
    isLtScalarExpr(expr) ||
    isLteScalarExpr(expr)
  ) {
    validateScalar(expr.left, accept, expr, "left");
    validateScalar(expr.right, accept, expr, "right");
  }
}

function validateString(
  expr: unknown,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  validateExpectedKind(expr, "string", accept, node, property);

  if (isConditionalStringExpr(expr)) {
    validateBoolean(expr.condition, accept, expr, "condition");
    validateString(expr.thenValue, accept, expr, "thenValue");
    validateString(expr.elseValue, accept, expr, "elseValue");
    return;
  }

  if (isConcatStringExpr(expr)) {
    for (const part of expr.parts ?? []) {
      validateString(part, accept, expr, "parts");
    }
    return;
  }

  if (isFixedStringExpr(expr)) {
    validateScalar(expr.value, accept, expr, "value");
  }
}

function validateVec2(
  expr: unknown,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  validateExpectedKind(expr, "vec2", accept, node, property);

  if (isVec2LiteralExpr(expr)) {
    validateScalar(expr.x, accept, expr, "x");
    validateScalar(expr.y, accept, expr, "y");
  }
}

function validateExpectedKind<T extends AstNode>(
  expr: unknown,
  expected: Exclude<ExprValueKind, "unknown" | "void">,
  accept: ValidationAcceptor,
  node: T,
  property: string,
): void {
  const actual = resolveExprType(expr);
  if (actual === "unknown" || actual === expected) {
    return;
  }

  accept("error", `Expected ${expected} expression, got ${actual}.`, {
    node,
    property: property as Properties<T>,
  });
}
