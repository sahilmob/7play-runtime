import { isPropertyAccess, type Access, type Entity } from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";
import { lower2DEntity } from "@/two-d/lowering/analysis";
import { has2DComponentCapability, type Lowered2DEntity } from "@/two-d/lowering/types";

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

export function resolveEntityAccess(
  entity: Entity,
  access: readonly Access[],
  lowered: Lowered2DEntity = lower2DEntity(entity),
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
      message: "Entity access only supports property segments.",
    };
  }

  if (access.length === 1) {
    const member = getAccessMemberName(first);
    switch (member) {
      case "angle":
        return requireCapability(
          entity,
          has2DComponentCapability(lowered, "angle"),
          "rotate",
          "scalar",
        );
      case "speed":
        return requireCapability(
          entity,
          has2DComponentCapability(lowered, "speed"),
          "speed",
          "scalar",
        );
      case "opacity":
        return requireCapability(
          entity,
          has2DComponentCapability(lowered, "opacity"),
          "opacity",
          "scalar",
        );
      case "width":
      case "height":
        return requireCapability(
          entity,
          has2DComponentCapability(lowered, "width"),
          "rect",
          "scalar",
        );
      case "pos":
        return requireCapability(entity, has2DComponentCapability(lowered, "pos"), "pos", "vec2");
      case "dir":
        return requireCapability(entity, has2DComponentCapability(lowered, "dir"), "dir", "vec2");
      case "velocity":
        return requireCapability(
          entity,
          has2DComponentCapability(lowered, "velocity"),
          "velocity",
          "vec2",
        );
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
      (firstMember === "pos" && has2DComponentCapability(lowered, "pos")) ||
      (firstMember === "dir" && has2DComponentCapability(lowered, "dir")) ||
      (firstMember === "velocity" && has2DComponentCapability(lowered, "velocity"))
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
