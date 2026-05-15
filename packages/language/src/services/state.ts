import {
  isBooleanStateBinding,
  isCallAccess,
  isEntity,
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
  if (isStateTarget(target)) {
    return resolveCurrentEntityStateAccess(access, options);
  }

  if (isEntity(target)) {
    return resolveNamedEntityStateAccess(target.states ?? [], access, options);
  }

  return undefined;
}

function resolveCurrentEntityStateAccess<FamilyKind extends string = never>(
  access: readonly Access[],
  options: ResolveStateBindingKindOptions<FamilyKind> = {},
): StateAccessResolution<FamilyKind> | undefined {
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

  return resolveBindingKind(binding, options);
}

function resolveNamedEntityStateAccess<FamilyKind extends string = never>(
  bindings: readonly StateBinding[],
  access: readonly Access[],
  options: ResolveStateBindingKindOptions<FamilyKind> = {},
): StateAccessResolution<FamilyKind> | undefined {
  if (access.length !== 2) {
    return undefined;
  }

  const [first, second] = access;
  if (!first || !isPropertyAccess(first)) {
    return undefined;
  }

  if (first.member.$refText !== "state") {
    return undefined;
  }

  if (!second) {
    return {
      kind: "invalid",
      message: "Entity state access must include a binding like entity.state.score.",
    };
  }

  if (isCallAccess(second)) {
    return {
      kind: "invalid",
      message: "State bindings are properties and cannot be called.",
    };
  }

  if (!isPropertyAccess(second)) {
    return {
      kind: "invalid",
      message: "Entity state access must use property syntax like entity.state.score.",
    };
  }

  const binding = bindings.find((candidate) => candidate.name === second.member.$refText);
  if (!binding) {
    return {
      kind: "invalid",
      message: `Unknown state binding: ${second.member.$refText ?? "?"}.`,
    };
  }

  return resolveBindingKind(binding, options);
}

function resolveBindingKind<FamilyKind extends string = never>(
  binding: StateBinding,
  options: ResolveStateBindingKindOptions<FamilyKind> = {},
): StateAccessResolution<FamilyKind> {
  const kind = resolveStateBindingKind(binding, options);
  if (kind === "unknown") {
    return {
      kind: "invalid",
      message: `Unsupported state binding kind: ${binding.$type}.`,
    };
  }

  return { binding, kind };
}
