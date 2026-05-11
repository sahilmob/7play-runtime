import { isCallAccess, isPropertyAccess, type Access } from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";

export type SoundControllerAccessKind = "scalar" | "boolean";

export type SoundControllerAccessResolution =
  | { kind: SoundControllerAccessKind }
  | {
      kind: "invalid";
      message: string;
    };

export function resolveSoundControllerAccess(
  access: readonly Access[],
): SoundControllerAccessResolution {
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
