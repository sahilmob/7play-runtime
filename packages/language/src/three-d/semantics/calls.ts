import {
  isEntityCallTarget,
  type CallArg,
  type CallSystem,
  type CallTarget,
} from "@/generated/ast";
import { resolveExprType } from "@/three-d/semantics/expression-resolution";

export type ResolvedCallTarget =
  | {
      kind: "entity";
      receiverRefText: string;
      method: string;
      expectedArgs: readonly [];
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
    if (method !== "destroy") {
      return {
        kind: "invalid",
        message: `Unknown entity call: ${method}()`,
      };
    }

    return {
      kind: "entity",
      receiverRefText: target.entity.$refText,
      method,
      expectedArgs: [],
    };
  }

  return {
    kind: "invalid",
    message: "Unknown call target.",
  };
}

function expectArgs(
  args: readonly CallArg[] | undefined,
  expected: readonly [],
): string | undefined {
  const actual = args ?? [];
  if (actual.length !== expected.length) {
    return `Expected ${expected.length} call argument(s), got ${actual.length}.`;
  }

  for (const [index] of expected.entries()) {
    const arg = actual[index];
    if (!arg) {
      return `Missing call argument ${index + 1}.`;
    }

    if (resolveExprType(arg) === "unknown") {
      return `Expected argument ${index + 1} to be valid.`;
    }
  }

  return undefined;
}
