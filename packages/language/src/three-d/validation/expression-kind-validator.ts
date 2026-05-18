import type { AstNode, ValidationAcceptor } from "langium";
import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isAnimateComponent,
  isConcatStringExpr,
  isConditionalStringExpr,
  isDetuneSoundOption,
  isDivScalarExpr,
  isEqScalarExpr,
  isFixedStringExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isIfSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isLtScalarExpr,
  isLteScalarExpr,
  isMoveBy3DSystem,
  isMoveTo3DSystem,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isOrBooleanExpr,
  isPlaySoundOnceSystem,
  isPos3DComponent,
  isRepeatSystem,
  isRepeatEachSystem,
  isRotate3DComponent,
  isRotateBy3DSystem,
  isScalarStateBinding,
  isScale3DComponent,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
  isStringStateBinding,
  isSubScalarExpr,
  isTintComponent,
  isVec3LiteralExpr,
  isVisibleComponent,
  isVolumeSoundOption,
  isBooleanStateBinding,
  type Component,
  type StateBinding,
  type Statement,
} from "@/generated/ast";
import { resolveStateAccess } from "@/services/state";
import { type ExprValueKind, resolveExprType } from "@/three-d/semantics/expression-resolution";

export function validateExpressionKindsInComponent(
  component: Component,
  accept: ValidationAcceptor,
): void {
  if (isAnimateComponent(component)) {
    validateString(component.clip, accept, component, "clip");
    if (component.fade) {
      validateScalar(component.fade, accept, component, "fade");
    }
    return;
  }

  if (isPos3DComponent(component)) {
    validateVec3(component.pos, accept, component, "pos");
    return;
  }

  if (isTintComponent(component)) {
    validateString(component.color, accept, component, "color");
    return;
  }

  if (isRotate3DComponent(component)) {
    validateVec3(component.rotation, accept, component, "rotation");
    return;
  }

  if (isScale3DComponent(component)) {
    if (component.scalar) {
      validateScalar(component.scalar, accept, component, "scalar");
    }
    if (component.vec3) {
      validateVec3(component.vec3, accept, component, "vec3");
    }
    return;
  }

  if (isVisibleComponent(component)) {
    validateBoolean(component.visible, accept, component, "visible");
  }
}

export function validateExpressionKindsInSystem(
  system: Statement,
  accept: ValidationAcceptor,
): void {
  if (isIfSystem(system)) {
    validateBoolean(system.condition, accept, system, "condition");
    for (const nested of system.thenBranch ?? []) {
      validateExpressionKindsInSystem(nested, accept);
    }
    for (const nested of system.elseBranch ?? []) {
      validateExpressionKindsInSystem(nested, accept);
    }
    return;
  }

  if (isRepeatSystem(system)) {
    validateScalar(system.count, accept, system, "count");
    for (const nested of system.body ?? []) {
      validateExpressionKindsInSystem(nested, accept);
    }
    return;
  }

  if (isRepeatEachSystem(system)) {
    for (const nested of system.body ?? []) {
      validateExpressionKindsInSystem(nested, accept);
    }
    return;
  }

  if (isLetSystem(system)) {
    validateScalar(system.value, accept, system, "value");
    return;
  }

  if (isMoveBy3DSystem(system)) {
    validateVec3(system.by, accept, system, "by");
    return;
  }

  if (isMoveTo3DSystem(system)) {
    validateVec3(system.position, accept, system, "position");
    return;
  }

  if (system.$type === "RenderTemplate3DSystem") {
    const renderSystem = system as Statement & {
      overrides?: Component[];
    };
    for (const component of renderSystem.overrides ?? []) {
      validateExpressionKindsInComponent(component, accept);
    }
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

  if (isRotateBy3DSystem(system)) {
    validateVec3(system.by, accept, system, "by");
    return;
  }

  if (isSetSystem(system)) {
    if (isLocalAssignmentTarget(system.target)) {
      validateScalar(system.value, accept, system, "value");
      return;
    }

    const stateResolution = resolveStateAccess(system.target.target.ref, system.target.access);
    if (stateResolution && stateResolution.kind !== "invalid") {
      if (stateResolution.kind === "scalar") {
        validateScalar(system.value, accept, system, "value");
      } else if (stateResolution.kind === "boolean") {
        validateBoolean(system.value, accept, system, "value");
      } else if (stateResolution.kind === "string") {
        validateString(system.value, accept, system, "value");
      }
    }
    return;
  }

  if (isSetVolumeSystem(system)) {
    validateScalar(system.value, accept, system, "value");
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

  if (isOrBooleanExpr(expr) || isAndBooleanExpr(expr)) {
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

function validateVec3(
  expr: unknown,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  validateExpectedKind(expr, "vec3", accept, node, property);

  if (isVec3LiteralExpr(expr)) {
    validateScalar(expr.x, accept, expr, "x");
    validateScalar(expr.y, accept, expr, "y");
    validateScalar(expr.z, accept, expr, "z");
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

function validateExpectedKind(
  expr: unknown,
  expected: ExprValueKind,
  accept: ValidationAcceptor,
  node: AstNode,
  property: string,
): void {
  const actual = resolveExprType(expr);
  if (actual === "unknown" || actual === expected) {
    return;
  }

  accept("error", `Expected ${expected} expression, got ${actual}.`, {
    node,
    property,
  });
}
