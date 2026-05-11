import {
  isCallAccess,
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

export function getAccessMemberName(access: Pick<Access, "member">): string | undefined {
  const member = access.member as unknown;
  if (typeof member === "string") {
    return member;
  }
  if (
    typeof member === "object" &&
    member !== null &&
    "$refText" in member &&
    typeof (member as { $refText?: unknown }).$refText === "string"
  ) {
    return (
      (member as { ref?: { name?: string }; $refText: string }).ref?.name ??
      (member as { $refText: string }).$refText
    );
  }
  return undefined;
}

export function resolveControllerAccess(access: readonly Access[]): AccessResolution {
  if (access.length !== 1) {
    return {
      kind: "invalid",
      message: "Sound controller access only supports a single property or call segment.",
    };
  }

  const [segment] = access;
  if (!segment) {
    return {
      kind: "invalid",
      message: "Sound controller access requires a property or call segment.",
    };
  }

  if (isPropertyAccess(segment)) {
    const member = getAccessMemberName(segment);
    if (member === "paused") {
      return { kind: "boolean" };
    }
    if (member === "volume" || member === "speed") {
      return { kind: "scalar" };
    }
    if (member === "time" || member === "duration") {
      return {
        kind: "invalid",
        message: `Sound controller member '${member}' must be called as ${member}().`,
      };
    }
    return {
      kind: "invalid",
      message: `Unknown sound controller property: ${member ?? "<unknown>"}`,
    };
  }

  if (isCallAccess(segment)) {
    const member = getAccessMemberName(segment);
    if (member === "time" || member === "duration") {
      return { kind: "scalar" };
    }
    if (member === "paused" || member === "volume" || member === "speed") {
      return {
        kind: "invalid",
        message: `Sound controller member '${member}' is a property and cannot be called.`,
      };
    }
    return {
      kind: "invalid",
      message: `Unknown sound controller call: ${member ?? "<unknown>"}()`,
    };
  }

  return {
    kind: "invalid",
    message: "Invalid sound controller access segment.",
  };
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
