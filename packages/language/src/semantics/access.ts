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
    if (segment.member === "paused") {
      return { kind: "boolean" };
    }
    if (segment.member === "volume" || segment.member === "speed") {
      return { kind: "scalar" };
    }
    if (segment.member === "time" || segment.member === "duration") {
      return {
        kind: "invalid",
        message: `Sound controller member '${segment.member}' must be called as ${segment.member}().`,
      };
    }
    return {
      kind: "invalid",
      message: `Unknown sound controller property: ${segment.member}`,
    };
  }

  if (isCallAccess(segment)) {
    if (segment.member === "time" || segment.member === "duration") {
      return { kind: "scalar" };
    }
    if (segment.member === "paused" || segment.member === "volume" || segment.member === "speed") {
      return {
        kind: "invalid",
        message: `Sound controller member '${segment.member}' is a property and cannot be called.`,
      };
    }
    return {
      kind: "invalid",
      message: `Unknown sound controller call: ${segment.member}()`,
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
    switch (first.member) {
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
          message: `Unknown entity property: ${first.member}`,
        };
    }
  }

  if (access.length === 2 && second && isPropertyAccess(second)) {
    if (
      (first.member === "pos" && hasComponent(entity, isPosComponent)) ||
      (first.member === "dir" && hasComponent(entity, isDirComponent)) ||
      (first.member === "velocity" && hasComponent(entity, isVelocityComponent))
    ) {
      if (second.member === "x" || second.member === "y") {
        return { kind: "scalar" };
      }
      return {
        kind: "invalid",
        message: `Unknown vector axis: ${second.member}. Expected x or y.`,
      };
    }

    return {
      kind: "invalid",
      message: `Entity property '${first.member}' does not support nested access.`,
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
