import type { Access } from "@/generated/ast";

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
