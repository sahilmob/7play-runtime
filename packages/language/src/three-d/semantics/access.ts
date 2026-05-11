import {
  isPos3DComponent,
  isPropertyAccess,
  isRotate3DComponent,
  isScale3DComponent,
  type Access,
  type Entity,
} from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";

export type AccessValueKind = "scalar" | "vec3";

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
      message: "3D entity access only supports property segments.",
    };
  }

  if (access.length === 1) {
    const member = getAccessMemberName(first);
    switch (member) {
      case "pos":
        return requireComponent(entity, isPos3DComponent, "pos", "vec3");
      case "rotate":
        return requireComponent(entity, isRotate3DComponent, "rotate", "vec3");
      case "scale":
        return requireComponent(entity, isScale3DComponent, "scale", "vec3");
      default:
        return {
          kind: "invalid",
          message: `Unknown 3D entity property: ${member ?? "<unknown>"}`,
        };
    }
  }

  if (access.length === 2 && second && isPropertyAccess(second)) {
    const firstMember = getAccessMemberName(first);
    const secondMember = getAccessMemberName(second);
    if (
      (firstMember === "pos" && hasComponent(entity, isPos3DComponent)) ||
      (firstMember === "rotate" && hasComponent(entity, isRotate3DComponent)) ||
      (firstMember === "scale" && hasComponent(entity, isScale3DComponent))
    ) {
      if (secondMember === "x" || secondMember === "y" || secondMember === "z") {
        return { kind: "scalar" };
      }
      return {
        kind: "invalid",
        message: `Unknown vector axis: ${secondMember ?? "<unknown>"}. Expected x, y, or z.`,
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
      "3D entity access only supports one property segment or a vector property followed by .x/.y/.z.",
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
