import {
  isAddScalarExpr,
  isAndBooleanExpr,
  isBooleanLiteralExpr,
  isConcatStringExpr,
  isConditionalStringExpr,
  isDivScalarExpr,
  isEqScalarExpr,
  isFixedStringExpr,
  isGenericRefExpr,
  isGtScalarExpr,
  isGteScalarExpr,
  isLocalScalarRefExpr,
  isLtScalarExpr,
  isLteScalarExpr,
  isMulScalarExpr,
  isNeScalarExpr,
  isNotBooleanExpr,
  isNumberLiteralExpr,
  isOverlapExpr,
  isOrBooleanExpr,
  isStringLiteralExpr,
  isSubScalarExpr,
  type GenericRefExpr,
} from "@/generated/ast";

export type SharedExprValueKind = "scalar" | "boolean" | "string" | "void" | "unknown";

type ResolveSharedExprTypeOptions<FamilyKind extends string> = {
  resolveGenericRefExpr: (expr: GenericRefExpr) => SharedExprValueKind | FamilyKind;
  resolveFamilyExpr?: (expr: unknown) => SharedExprValueKind | FamilyKind;
};

export function resolveSharedExprType<FamilyKind extends string>(
  expr: unknown,
  options: ResolveSharedExprTypeOptions<FamilyKind>,
): SharedExprValueKind | FamilyKind {
  if (typeof expr === "number") {
    return "scalar";
  }

  if (typeof expr === "boolean") {
    return "boolean";
  }

  if (typeof expr === "string") {
    return "string";
  }

  if (
    isNumberLiteralExpr(expr) ||
    isAddScalarExpr(expr) ||
    isSubScalarExpr(expr) ||
    isMulScalarExpr(expr) ||
    isDivScalarExpr(expr) ||
    isLocalScalarRefExpr(expr)
  ) {
    return "scalar";
  }

  if (isGenericRefExpr(expr)) {
    return options.resolveGenericRefExpr(expr);
  }

  if (
    isBooleanLiteralExpr(expr) ||
    isNotBooleanExpr(expr) ||
    isOrBooleanExpr(expr) ||
    isAndBooleanExpr(expr) ||
    isOverlapExpr(expr) ||
    isEqScalarExpr(expr) ||
    isNeScalarExpr(expr) ||
    isGtScalarExpr(expr) ||
    isGteScalarExpr(expr) ||
    isLtScalarExpr(expr) ||
    isLteScalarExpr(expr)
  ) {
    return "boolean";
  }

  if (
    isStringLiteralExpr(expr) ||
    isConditionalStringExpr(expr) ||
    isConcatStringExpr(expr) ||
    isFixedStringExpr(expr)
  ) {
    return "string";
  }

  if (options.resolveFamilyExpr) {
    return options.resolveFamilyExpr(expr);
  }

  return "unknown";
}
