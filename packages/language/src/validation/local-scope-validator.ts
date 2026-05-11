import type { AstNode, ValidationAcceptor } from "langium";
import {
  isArrowKeysMovementSystem,
  isCallSystem,
  isConstantVelocitySystem,
  isDrawRectSystem,
  isIfSystem,
  isKaboomSystem,
  isLetSystem,
  isLocalAssignmentTarget,
  isLocalScalarRefExpr,
  isMoveBySystem,
  isMoveToSystem,
  isPlaySoundOnceSystem,
  isRotateSystem,
  isSetSystem,
  isSetVolumeSystem,
  isSpeedSoundOption,
  isSoundControllerSystem,
  isSpinSystem,
  isVolumeSoundOption,
  type Component,
  type Statement,
} from "../generated/ast";

function forEachLocalRef(node: AstNode, visit: (name: string, refNode: AstNode) => void): void {
  const visited = new Set<AstNode>();
  walkAst(
    node,
    (current) => {
      if (isLocalScalarRefExpr(current)) {
        visit(current.local, current);
      }
    },
    visited,
  );
}

function walkAst(node: AstNode, visit: (node: AstNode) => void, visited: Set<AstNode>): void {
  if (visited.has(node)) {
    return;
  }

  visited.add(node);
  visit(node);

  for (const value of Object.values(node as unknown as Record<string, unknown>)) {
    if (isAstNode(value)) {
      walkAst(value, visit, visited);
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        if (isAstNode(item)) {
          walkAst(item, visit, visited);
        }
      }
    }
  }
}

function isAstNode(value: unknown): value is AstNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "$type" in value &&
    typeof (value as { $type: unknown }).$type === "string"
  );
}

function validateLocalRefsInNode(
  node: AstNode,
  scope: ReadonlySet<string>,
  accept: ValidationAcceptor,
): void {
  if (!isAstNode(node)) {
    return;
  }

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

  if (isLetSystem(system)) {
    validateLocalRefsInNode(system.value, scope, accept);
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
      if (!scope.has(system.target.local.local)) {
        accept("error", `Unknown local binding: ${system.target.local.local}`, {
          node: system.target.local,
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
