import type { AstNode, ValidationAcceptor } from "langium";
import {
  isArrowKeysMovementSystem,
  isCallSystem,
  isConstantVelocitySystem,
  isDrawRectSystem,
  isIfSystem,
  isKaboomSystem,
  isLocalAssignmentTarget,
  isMoveBySystem,
  isMoveToSystem,
  isPlaySoundOnceSystem,
  isRepeatSystem,
  isRotateSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSpeedSoundOption,
  isSoundControllerSystem,
  isSpinSystem,
  isVolumeSoundOption,
  type Component,
  type StateBinding,
  type Statement,
} from "@/generated/ast";
import { forEachLocalRef } from "@/validation/validation-utils";

function validateLocalRefsInNode(
  node: AstNode,
  scope: ReadonlySet<string>,
  accept: ValidationAcceptor,
): void {
  forEachLocalRef(node, (name, refNode) => {
    if (!scope.has(name)) {
      accept("error", `Unknown local binding: ${name}`, {
        node: refNode,
        property: "target",
      });
    }
  });
}

export function validateComponentLocals(
  components: readonly Component[] | undefined,
  accept: ValidationAcceptor,
): void {
  for (const component of components ?? []) {
    forEachLocalRef(component, (name, refNode) => {
      accept("error", `Locals are not available in components: ${name}`, {
        node: refNode,
        property: "target",
      });
    });
  }
}

export function validateStateLocals(
  states: readonly StateBinding[] | undefined,
  accept: ValidationAcceptor,
): void {
  for (const state of states ?? []) {
    forEachLocalRef(state, (name, refNode) => {
      accept("error", `Locals are not available in state declarations: ${name}`, {
        node: refNode,
        property: "target",
      });
    });
  }
}

export function validateSystemBlockLocals(
  systems: readonly Statement[] | undefined,
  accept: ValidationAcceptor,
  parentScope: ReadonlySet<string> = new Set<string>(),
): void {
  const scope = new Set(parentScope);

  for (const system of systems ?? []) {
    validateSystemLocals(system, accept, scope);

    if (system.$type === "LetSystem") {
      scope.add((system as Statement & { name: string }).name);
    }
  }
}

function validateSystemLocals(
  system: Statement,
  accept: ValidationAcceptor,
  scope: ReadonlySet<string>,
): void {
  if (isArrowKeysMovementSystem(system)) {
    validateLocalRefsInNode(system.speed, scope, accept);
    return;
  }

  if (isCallSystem(system)) {
    for (const arg of system.args ?? []) {
      validateLocalRefsInNode(arg, scope, accept);
    }
    return;
  }

  if (isConstantVelocitySystem(system)) {
    validateLocalRefsInNode(system.velocity, scope, accept);
    return;
  }

  if (isDrawRectSystem(system)) {
    validateLocalRefsInNode(system.pos, scope, accept);
    validateLocalRefsInNode(system.width, scope, accept);
    validateLocalRefsInNode(system.height, scope, accept);
    return;
  }

  if (isIfSystem(system)) {
    validateLocalRefsInNode(system.condition, scope, accept);
    validateSystemBlockLocals(system.thenBranch, accept, scope);
    validateSystemBlockLocals(system.elseBranch, accept, scope);
    return;
  }

  if (isKaboomSystem(system)) {
    validateLocalRefsInNode(system.position, scope, accept);
    return;
  }

  if (system.$type === "LetSystem") {
    validateLocalRefsInNode((system as Statement & { value: AstNode }).value, scope, accept);
    return;
  }

  if (isRepeatSystem(system)) {
    validateLocalRefsInNode(system.count, scope, accept);
    const repeatScope = new Set(scope);
    repeatScope.add(system.local || "index");
    validateSystemBlockLocals(system.body, accept, repeatScope);
    return;
  }

  if (isMoveBySystem(system)) {
    validateLocalRefsInNode(system.by, scope, accept);
    return;
  }

  if (isMoveToSystem(system)) {
    validateLocalRefsInNode(system.position, scope, accept);
    return;
  }

  if (isPlaySoundOnceSystem(system)) {
    for (const option of system.options ?? []) {
      if (isVolumeSoundOption(option)) {
        validateLocalRefsInNode(option.volume, scope, accept);
      }
      if (isSpeedSoundOption(option)) {
        validateLocalRefsInNode(option.speed, scope, accept);
      }
    }
    return;
  }

  if (isRotateSystem(system)) {
    validateLocalRefsInNode(system.by, scope, accept);
    return;
  }

  if (isSetSystem(system)) {
    if (isLocalAssignmentTarget(system.target)) {
      if (!scope.has(system.target.local.$refText ?? "")) {
        accept("error", `Unknown local binding: ${system.target.local.$refText ?? ""}`, {
          node: system.target,
          property: "local",
        });
      }
    }
    validateLocalRefsInNode(system.value, scope, accept);
    return;
  }

  if (isSetVolumeSystem(system)) {
    validateLocalRefsInNode(system.value, scope, accept);
    return;
  }

  if (isSoundControllerSystem(system)) {
    for (const option of system.options ?? []) {
      if (isVolumeSoundOption(option)) {
        validateLocalRefsInNode(option.volume, scope, accept);
      }
      if (isSpeedSoundOption(option)) {
        validateLocalRefsInNode(option.speed, scope, accept);
      }
    }
    return;
  }

  if (isSpinSystem(system)) {
    validateLocalRefsInNode(system.speed, scope, accept);
  }
}
