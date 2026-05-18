import type { ValidationAcceptor } from "langium";
import {
  isAddScalarExpr,
  isBooleanLiteralExpr,
  isDivScalarExpr,
  isDraggableComponent,
  isDragEnd3DEvent,
  isDragMove3DEvent,
  isDragStart3DEvent,
  isEnter3DEvent,
  isExit3DEvent,
  isGenericRefExpr,
  isJoystickComponent,
  isMulScalarExpr,
  isNumberLiteralExpr,
  isPos3DComponent,
  isRenderTemplate3DSystem,
  isRotate3DComponent,
  isScale3DComponent,
  isSubScalarExpr,
  isTouchStart3DEvent,
  isTintComponent,
  isUpdate3DEvent,
  isVec3LiteralExpr,
  isVisibleComponent,
  isModelComponent,
  type Entity as EntityNode,
  type Prefab3D,
  type RenderTemplate3DSystem,
  type ScalarExpr,
  type Statement,
} from "@/generated/ast";
import type { Lowered3DProgram } from "@/three-d/lowering/types";
import { getVisualStatements } from "@/three-d/lowering/entity";
import { lower3DStatements } from "@/three-d/lowering/statements";
import { validateOverlapLifecycleEvents } from "@/three-d/validation/overlap-lifecycle-validator";

export function validateRenderTemplateStatement(
  system: Statement,
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  if (system.$type === "IfSystem") {
    const ifSystem = system as Statement & { thenBranch?: Statement[]; elseBranch?: Statement[] };
    for (const nested of ifSystem.thenBranch ?? []) {
      validateRenderTemplateStatement(nested, accept, loweredProgram);
    }
    for (const nested of ifSystem.elseBranch ?? []) {
      validateRenderTemplateStatement(nested, accept, loweredProgram);
    }
    return;
  }

  if (system.$type === "RepeatSystem" || system.$type === "RepeatEachSystem") {
    const repeatSystem = system as Statement & { body?: Statement[] };
    for (const nested of repeatSystem.body ?? []) {
      validateRenderTemplateStatement(nested, accept, loweredProgram);
    }
    return;
  }

  if (!isRenderTemplate3DSystem(system)) {
    return;
  }

  const template = resolveRenderTemplateTarget(system, loweredProgram);
  if (!template) {
    return;
  }
  validateRenderTemplateDefinition(template, accept, loweredProgram);
  validateRenderTemplateOverrides(system, accept);
}

function resolveRenderTemplateTarget(
  system: RenderTemplate3DSystem,
  _loweredProgram?: Lowered3DProgram,
): EntityNode | Prefab3D | undefined {
  return system.prefab?.ref ?? system.entity?.ref;
}

function validateRenderTemplateDefinition(
  entity: EntityNode,
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  const visuals = getVisualStatements(entity);
  const spawnOwner = entity as EntityNode & { spawns?: unknown[] };
  if (spawnOwner.spawns && spawnOwner.spawns.length > 0) {
    accept("error", "Rendered entity/prefab templates cannot include spawns.", {
      node: entity,
      property: "children",
    });
  }

  for (const event of entity.events ?? []) {
    if (
      !isUpdate3DEvent(event) &&
      !isTouchStart3DEvent(event) &&
      !isDragStart3DEvent(event) &&
      !isDragMove3DEvent(event) &&
      !isDragEnd3DEvent(event) &&
      !isEnter3DEvent(event) &&
      !isExit3DEvent(event)
    ) {
      accept(
        "error",
        "Rendered entity/prefab templates only support update, touchStart, drag, and overlap events yet.",
        {
          node: event,
        },
      );
    }
  }

  if (loweredProgram) {
    validateOverlapLifecycleEvents(entity as never, accept, loweredProgram);
  }

  for (const system of lower3DStatements([...entity.systems, ...visuals], entity)) {
    switch (system.kind) {
      case "createSoundController":
      case "whileOverlapping":
        accept(
          "error",
          `Rendered entity/prefab templates do not support '${system.kind}' systems yet.`,
          {
            node: entity,
            property: "systems",
          },
        );
        break;
    }
  }

  for (const component of entity.components ?? []) {
    if (isPos3DComponent(component) && !isStaticVec3(component.pos)) {
      accept("error", "Rendered entity/prefab templates require static position values.", {
        node: component,
        property: "pos",
      });
    }
    if (isRotate3DComponent(component) && !isStaticVec3(component.rotation)) {
      accept("error", "Rendered entity/prefab templates require static rotation values.", {
        node: component,
        property: "rotation",
      });
    }
    if (isScale3DComponent(component)) {
      if (component.scalar && !isStaticScalar(component.scalar)) {
        accept("error", "Rendered entity/prefab templates require static scale values.", {
          node: component,
          property: "scalar",
        });
      }
      if (component.vec3 && !isStaticVec3(component.vec3)) {
        accept("error", "Rendered entity/prefab templates require static scale values.", {
          node: component,
          property: "vec3",
        });
      }
    }
    if (isVisibleComponent(component) && !isBooleanLiteralExpr(component.visible)) {
      accept("error", "Rendered entity/prefab templates require static visible values.", {
        node: component,
        property: "visible",
      });
    }
  }

  for (const child of entity.children ?? []) {
    validateRenderTemplateDefinition(child, accept, loweredProgram);
  }
}

function validateRenderTemplateOverrides(
  system: RenderTemplate3DSystem,
  accept: ValidationAcceptor,
): void {
  for (const component of system.overrides ?? []) {
    if (
      isModelComponent(component) ||
      isTintComponent(component) ||
      isPos3DComponent(component) ||
      isRotate3DComponent(component) ||
      isScale3DComponent(component) ||
      isVisibleComponent(component)
    ) {
      continue;
    }

    const name = getRenderOverrideComponentName(component);
    accept("error", `Render overrides currently support visual components only, not '${name}'.`, {
      node: component,
    });
  }
}

function getRenderOverrideComponentName(
  component: NonNullable<EntityNode["components"]>[number],
): string {
  if (isDraggableComponent(component)) return "draggable";
  if (isJoystickComponent(component)) return "joystick";
  return component.$type;
}

function isStaticVec3(expr: unknown): boolean {
  return (
    isVec3LiteralExpr(expr) &&
    isStaticScalar(expr.x) &&
    isStaticScalar(expr.y) &&
    isStaticScalar(expr.z)
  );
}

function isStaticScalar(expr: ScalarExpr): boolean {
  if (isNumberLiteralExpr(expr)) {
    return true;
  }
  if (isGenericRefExpr(expr)) {
    return false;
  }
  if (
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr)
  ) {
    return isStaticScalar(expr.left) && isStaticScalar(expr.right);
  }
  return false;
}
