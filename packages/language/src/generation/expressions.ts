import { stringify } from "@/lib/helpers";

export const buildExpression = (expr: any) => {
  return buildStringExpression(expr);
};

const buildStringExpression = (expr: any): string => {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  return "";
};
