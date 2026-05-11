import {
  isDirComponent,
  isOpacityComponent,
  isPosComponent,
  isPropertyAccess,
  isRectComponent,
  isRotateComponent,
  isSpeedComponent,
  isVelocityComponent,
  type Access,
  type Entity,
} from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";

export type AccessValueKind = "scalar" | "boolean" | "vec2";

export type AccessResolution =
  | { kind: AccessValueKind }
  | {
      kind: "invalid";
      message: string;
    };

function getEntityDisplayName(entity: Entity): string {
  return entity.name ?? "root";
}

export function resolveEntityAccess(entity: Entity, access: readonly Access[]): AccessResolution {
  if (access.length === 0) {
    return {
      kind: "invalid",
      message: "Entity access requires at least one property segment.",
    };
  }

  const [first, second] = access;
  if (!first || !isPropertyAccess(first)) {
    return {
      kind: "invalid",
      message: "Entity access only supports property segments.",
    };
  }

  if (access.length === 1) {
    const member = getAccessMemberName(first);
    switch (member) {
      case "angle":
        return requireComponent(entity, isRotateComponent, "rotate", "scalar");
      case "speed":
        return requireComponent(entity, isSpeedComponent, "speed", "scalar");
      case "opacity":
        return requireComponent(entity, isOpacityComponent, "opacity", "scalar");
      case "width":
      case "height":
        return requireComponent(entity, isRectComponent, "rect", "scalar");
      case "pos":
        return requireComponent(entity, isPosComponent, "pos", "vec2");
      case "dir":
        return requireComponent(entity, isDirComponent, "dir", "vec2");
      case "velocity":
        return requireComponent(entity, isVelocityComponent, "velocity", "vec2");
      default:
        return {
          kind: "invalid",
          message: `Unknown entity property: ${member ?? "<unknown>"}`,
        };
    }
  }

  if (access.length === 2 && second && isPropertyAccess(second)) {
    const firstMember = getAccessMemberName(first);
    const secondMember = getAccessMemberName(second);
    if (
      (firstMember === "pos" && hasComponent(entity, isPosComponent)) ||
      (firstMember === "dir" && hasComponent(entity, isDirComponent)) ||
      (firstMember === "velocity" && hasComponent(entity, isVelocityComponent))
    ) {
      if (secondMember === "x" || secondMember === "y") {
        return { kind: "scalar" };
      }
      return {
        kind: "invalid",
        message: `Unknown vector axis: ${secondMember ?? "<unknown>"}. Expected x or y.`,
      };
    }

    return {
      kind: "invalid",
      message: `Entity property '${firstMember ?? "<unknown>"}' does not support nested access.`,
    };
  }

  return {
    kind: "invalid",
    message:
      "Entity access only supports one property segment or a vector property followed by .x/.y.",
  };
}

function hasComponent<T extends Entity["components"][number]>(
  entity: Entity,
  predicate: (component: Entity["components"][number]) => component is T,
): boolean {
  return entity.components.some(predicate);
}

function requireComponent<T extends Entity["components"][number]>(
  entity: Entity,
  predicate: (component: Entity["components"][number]) => component is T,
  componentName: string,
  kind: AccessValueKind,
): AccessResolution {
  if (hasComponent(entity, predicate)) {
    return { kind };
  }

  return {
    kind: "invalid",
    message: `Entity '${getEntityDisplayName(entity)}' requires a ${componentName} component for this access.`,
  };
}
