import {
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isBuiltinScalarRefExpr,
  isControllerAccessExpr,
  isEntityAccessExpr,
  isEqScalarExpr,
  isFixedStringExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isLocalScalarRefExpr,
  isLtScalarExpr,
  isLteScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOrBooleanExpr,
  isStringLiteralExpr,
  isSubScalarExpr,
  isAddScalarExpr,
  isMulScalarExpr,
  isDivScalarExpr,
  isConcatStringExpr,
  isConditionalStringExpr,
  isVec2CallArg,
  isEntityCallTarget,
  isEventCallTarget,
  isSoundControllerCallTarget,
  type CallArg,
  type CallSystem,
} from "@/generated/ast";
import { resolveControllerAccess, resolveEntityAccess } from "@/semantics/access";

type ControllerAccessLike = {
  access: Parameters<typeof resolveControllerAccess>[0];
};

type EntityAccessLike = {
  access: Parameters<typeof resolveEntityAccess>[1];
  entity: {
    ref?: Parameters<typeof resolveEntityAccess>[0];
  };
};

export function getInvalidCallSystemMessage(system: CallSystem): string | undefined {
  if (isEntityCallTarget(system.target)) {
    if (system.target.method === "destroy") {
      return expectArgs(system.args, []);
    }
    if (system.target.method === "nudge") {
      return expectArgs(system.args, ["vec2"]);
    }
    return undefined;
  }

  if (isEventCallTarget(system.target)) {
    if (system.target.method === "cancel") {
      return expectArgs(system.args, []);
    }
    return undefined;
  }

  if (isSoundControllerCallTarget(system.target)) {
    if (system.target.method === "seek") {
      return expectArgs(system.args, ["scalar"]);
    }
    if (system.target.method === "setLabel") {
      return expectArgs(system.args, ["string", "boolean"]);
    }
    return undefined;
  }

  return "Unknown call target.";
}

type ArgKind = "boolean" | "scalar" | "string" | "vec2";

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
      return isVec2CallArg(arg);
  }
}

function isBooleanLikeArg(arg: CallArg): boolean {
  if (
    isBooleanLiteralExpr(arg) ||
    isNotBooleanExpr(arg) ||
    isOrBooleanExpr(arg) ||
    isAndBooleanExpr(arg) ||
    isEqScalarExpr(arg) ||
    isNeScalarExpr(arg) ||
    isGtScalarExpr(arg) ||
    isGteScalarExpr(arg) ||
    isLtScalarExpr(arg) ||
    isLteScalarExpr(arg)
  ) {
    return true;
  }

  return isBooleanControllerAccessArg(arg);
}

function isScalarLikeArg(arg: CallArg): boolean {
  if (
    isNumberLiteralExpr(arg) ||
    isAddScalarExpr(arg) ||
    isSubScalarExpr(arg) ||
    isMulScalarExpr(arg) ||
    isDivScalarExpr(arg) ||
    isLocalScalarRefExpr(arg) ||
    isBuiltinScalarRefExpr(arg)
  ) {
    return true;
  }

  if (isScalarControllerAccessArg(arg)) {
    return true;
  }

  if (isScalarEntityAccessArg(arg)) {
    return true;
  }

  return false;
}

function isStringLikeArg(arg: CallArg): boolean {
  return (
    isStringLiteralExpr(arg) ||
    isConditionalStringExpr(arg) ||
    isConcatStringExpr(arg) ||
    isFixedStringExpr(arg)
  );
}

function isBooleanControllerAccessArg(arg: CallArg): boolean {
  const access = getControllerAccess(arg);
  return access !== undefined && resolveControllerAccess(access.access).kind === "boolean";
}

function isScalarControllerAccessArg(arg: CallArg): boolean {
  const access = getControllerAccess(arg);
  return access !== undefined && resolveControllerAccess(access.access).kind === "scalar";
}

function isScalarEntityAccessArg(arg: CallArg): boolean {
  const access = getEntityAccess(arg);
  return (
    access !== undefined &&
    access.entity.ref !== undefined &&
    resolveEntityAccess(access.entity.ref, access.access).kind === "scalar"
  );
}

function getControllerAccess(arg: CallArg): ControllerAccessLike | undefined {
  return isControllerAccessExpr(arg) ? (arg as ControllerAccessLike) : undefined;
}

function getEntityAccess(arg: CallArg): EntityAccessLike | undefined {
  return isEntityAccessExpr(arg) ? (arg as EntityAccessLike) : undefined;
}
