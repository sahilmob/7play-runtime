import { isPropertyAccess, type Access, type Entity } from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";
import { lower3DEntity } from "@/three-d/lowering/analysis";
import { has3DTransform, type Lowered3DEntity } from "@/three-d/lowering/types";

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

export function resolveEntityAccess(
  entity: Entity,
  access: readonly Access[],
  lowered: Lowered3DEntity = lower3DEntity(entity),
): AccessResolution {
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
        return requireCapability(entity, has3DTransform(lowered, "pos"), "pos", "vec3");
      case "rotate":
        return requireCapability(entity, has3DTransform(lowered, "rotate"), "rotate", "vec3");
      case "scale":
        return requireCapability(entity, has3DTransform(lowered, "scale"), "scale", "vec3");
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
      (firstMember === "pos" && has3DTransform(lowered, "pos")) ||
      (firstMember === "rotate" && has3DTransform(lowered, "rotate")) ||
      (firstMember === "scale" && has3DTransform(lowered, "scale"))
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

function requireCapability(
  entity: Entity,
  available: boolean,
  componentName: string,
  kind: AccessValueKind,
): AccessResolution {
  if (available) {
    return { kind };
  }

  return {
    kind: "invalid",
    message: `Entity '${getEntityDisplayName(entity)}' requires a ${componentName} component for this access.`,
  };
}
