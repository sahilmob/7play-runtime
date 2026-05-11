import type { AstNode, ValidationAcceptor } from "langium";
import {
  isCallSystem,
  isDetuneSoundOption,
  isIfSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isMoveBy3DSystem,
  isMoveTo3DSystem,
  isPlaySoundOnceSystem,
  isRotateBy3DSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSoundControllerSystem,
  isSpeedSoundOption,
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
        property: "local",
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
        property: "local",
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
        property: "local",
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

    if (isLetSystem(system)) {
      scope.add(system.name);
    }
  }
}

function validateSystemLocals(
  system: Statement,
  accept: ValidationAcceptor,
  scope: ReadonlySet<string>,
): void {
  if (isCallSystem(system)) {
    for (const arg of system.args ?? []) {
      validateLocalRefsInNode(arg, scope, accept);
    }
    return;
  }

  if (isIfSystem(system)) {
    validateLocalRefsInNode(system.condition, scope, accept);
    validateSystemBlockLocals(system.thenBranch, accept, scope);
    validateSystemBlockLocals(system.elseBranch, accept, scope);
    return;
  }

  if (isLetSystem(system)) {
    validateLocalRefsInNode(system.value, scope, accept);
    return;
  }

  if (isMoveBy3DSystem(system)) {
    validateLocalRefsInNode(system.by, scope, accept);
    return;
  }

  if (isMoveTo3DSystem(system)) {
    validateLocalRefsInNode(system.position, scope, accept);
    return;
  }

  if (isPlaySoundOnceSystem(system) || isSoundControllerSystem(system)) {
    for (const option of system.options ?? []) {
      if (isDetuneSoundOption(option)) {
        validateLocalRefsInNode(option.detune, scope, accept);
      }
      if (isVolumeSoundOption(option)) {
        validateLocalRefsInNode(option.volume, scope, accept);
      }
      if (isSpeedSoundOption(option)) {
        validateLocalRefsInNode(option.speed, scope, accept);
      }
    }
    return;
  }

  if (isRotateBy3DSystem(system)) {
    validateLocalRefsInNode(system.by, scope, accept);
    return;
  }

  if (isSetSystem(system)) {
    if (isLocalAssignmentTarget(system.target) && !scope.has(system.target.local.local)) {
      accept("error", `Unknown local binding: ${system.target.local.local}`, {
        node: system.target.local,
        property: "local",
      });
    }
    validateLocalRefsInNode(system.value, scope, accept);
    return;
  }

  if (isSetVolumeSystem(system)) {
    validateLocalRefsInNode(system.value, scope, accept);
  }
}
