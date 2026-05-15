import { isPropertyAccess, type Access } from "@/generated/ast";
import { getAccessMemberName } from "@/services/access-members";

export type PointerAccessResolution =
  | { kind: "scalar" | "vec3" }
  | {
      kind: "invalid";
      message: string;
    };

export function resolvePointerAccess(access: readonly Access[]): PointerAccessResolution {
  if (access.length === 0) {
    return { kind: "vec3" };
  }

  if (access.length === 1 && isPropertyAccess(access[0])) {
    const member = getAccessMemberName(access[0]);
    if (member === "x" || member === "y" || member === "z") {
      return { kind: "scalar" };
    }

    return {
      kind: "invalid",
      message: `Unknown pointer axis: ${member ?? "<unknown>"}. Expected x, y, or z.`,
    };
  }

  return {
    kind: "invalid",
    message:
      "Pointer access only supports bare 'pointer' or 'pointer.x' / 'pointer.y' / 'pointer.z'.",
  };
}
