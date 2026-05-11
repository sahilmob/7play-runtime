import {
  isEntityCallTarget,
  isEventCallTarget,
  isSoundControllerCallTarget,
  type CallTarget,
  type CallArg,
  type CallSystem,
} from "@/generated/ast";
import { resolveExprType } from "@/two-d/semantics/expression-resolution";

export type CallTargetKind = "entity" | "event" | "controller";
type ArgKind = "boolean" | "scalar" | "string" | "vec2";

export type ResolvedCallTarget =
  | {
      kind: CallTargetKind;
      receiverRefText: string;
      method: string;
      expectedArgs: readonly ArgKind[];
    }
  | {
      kind: "invalid";
      message: string;
    };

export function getInvalidCallSystemMessage(system: CallSystem): string | undefined {
  const target = resolveCallTarget(system.target);
  if (target.kind === "invalid") {
    return target.message;
  }

  return expectArgs(system.args, target.expectedArgs);
}

export function resolveCallTarget(target: CallTarget): ResolvedCallTarget {
  if (isEntityCallTarget(target)) {
    const method = target.method.ref?.name ?? target.method.$refText;
    if (method !== "destroy" && method !== "nudge") {
      return {
        kind: "invalid",
        message: `Unknown entity call: ${method}()`,
      };
    }
    return {
      kind: "entity",
      receiverRefText: target.entity.$refText,
      method,
      expectedArgs: method === "destroy" ? [] : ["vec2"],
    };
  }

  if (isEventCallTarget(target)) {
    const method = target.method.ref?.name ?? target.method.$refText;
    if (method !== "cancel") {
      return {
        kind: "invalid",
        message: `Unknown event call: ${method}()`,
      };
    }
    return {
      kind: "event",
      receiverRefText: target.event.$refText,
      method,
      expectedArgs: [],
    };
  }

  if (isSoundControllerCallTarget(target)) {
    const method = target.method.ref?.name ?? target.method.$refText;
    if (method !== "seek" && method !== "setLabel") {
      return {
        kind: "invalid",
        message: `Unknown sound controller call: ${method}()`,
      };
    }
    return {
      kind: "controller",
      receiverRefText: target.controller.$refText,
      method,
      expectedArgs: method === "seek" ? ["scalar"] : ["string", "boolean"],
    };
  }

  return {
    kind: "invalid",
    message: "Unknown call target.",
  };
}

function expectArgs(
  args: readonly CallArg[] | undefined,
  expected: readonly ArgKind[],
): string | undefined {
  const actual = args ?? [];
  if (actual.length !== expected.length) {
    return `Expected ${expected.length} call argument(s), got ${actual.length}.`;
  }

  for (const [index, kind] of expected.entries()) {
    const arg = actual[index];
    if (!arg) {
      return `Missing call argument ${index + 1}.`;
    }
    if (!matchesArgKind(arg, kind)) {
      return `Expected argument ${index + 1} to be ${kind}.`;
    }
  }

  return undefined;
}

function matchesArgKind(arg: CallArg, kind: ArgKind): boolean {
  switch (kind) {
    case "boolean":
      return isBooleanLikeArg(arg);
    case "scalar":
      return isScalarLikeArg(arg);
    case "string":
      return isStringLikeArg(arg);
    case "vec2":
      return resolveExprType(arg) === "vec2";
  }
}

function isBooleanLikeArg(arg: CallArg): boolean {
  return resolveExprType(arg) === "boolean";
}

function isScalarLikeArg(arg: CallArg): boolean {
  return resolveExprType(arg) === "scalar";
}

function isStringLikeArg(arg: CallArg): boolean {
  return resolveExprType(arg) === "string";
}
