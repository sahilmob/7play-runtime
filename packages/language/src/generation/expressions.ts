import { stringify } from "@/lib/helpers.js";

export const buildExpression = (expr: any) => {
  buildStringExpression(expr);
};

const buildStringExpression = (expr: any): string => {
  if (typeof expr === "string") {
    return stringify(expr);
  }

  return "";
};
