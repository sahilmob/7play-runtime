import {
  isBooleanStateBinding,
  isCallAccess,
  isPropertyAccess,
  isScalarStateBinding,
  isStateBinding,
  isStateTarget,
  isStringStateBinding,
  type Access,
  type StateBinding,
} from "@/generated/ast";

export type SharedStateValueKind = "scalar" | "boolean" | "string";

type ResolveStateBindingKindOptions<FamilyKind extends string> = {
  resolveFamilyBindingKind?: (binding: StateBinding) => FamilyKind | "unknown";
};

export type StateAccessResolution<FamilyKind extends string = never> =
  | { binding: StateBinding; kind: SharedStateValueKind | FamilyKind }
  | { kind: "invalid"; message: string };

export function resolveStateBindingKind<FamilyKind extends string = never>(
  binding: StateBinding,
  options: ResolveStateBindingKindOptions<FamilyKind> = {},
): SharedStateValueKind | FamilyKind | "unknown" {
  if (isScalarStateBinding(binding)) {
    return "scalar";
  }

  if (isBooleanStateBinding(binding)) {
    return "boolean";
  }

  if (isStringStateBinding(binding)) {
    return "string";
  }

  return options.resolveFamilyBindingKind?.(binding) ?? "unknown";
}

export function resolveStateAccess<FamilyKind extends string = never>(
  target: unknown,
  access: readonly Access[],
  options: ResolveStateBindingKindOptions<FamilyKind> = {},
): StateAccessResolution<FamilyKind> | undefined {
  if (!isStateTarget(target)) {
    return undefined;
  }

  if (access.length !== 1) {
    return {
      kind: "invalid",
      message: "State access must be a single property like state.score.",
    };
  }

  const [segment] = access;
  if (!segment) {
    return {
      kind: "invalid",
      message: "State access must include a property name.",
    };
  }

  if (isCallAccess(segment)) {
    return {
      kind: "invalid",
      message: "State bindings are properties and cannot be called.",
    };
  }

  if (!isPropertyAccess(segment)) {
    return {
      kind: "invalid",
      message: "State access must use property syntax like state.score.",
    };
  }

  const binding = segment.member.ref;
  if (!binding || !isStateBinding(binding)) {
    return {
      kind: "invalid",
      message: `Unknown state binding: ${segment.member.$refText ?? "?"}.`,
    };
  }

  const kind = resolveStateBindingKind(binding, options);
  if (kind === "unknown") {
    return {
      kind: "invalid",
      message: `Unsupported state binding kind: ${binding.$type}.`,
    };
  }

  return { binding, kind };
}
