import { stringify } from "@/lib/helpers";

export const buildExpression = (expr: unknown) => {
  return buildStringExpression(expr);
};

const buildStringExpression = (expr: unknown): string => {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  return "";
};
