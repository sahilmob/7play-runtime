import type { AstNode, ValidationAcceptor } from "langium";
import { isOverlapExpr } from "@/generated/ast";
import { validateOverlapEntity } from "@/three-d/semantics/overlap";
import { walkAst } from "@/validation/validation-utils";

export function validateOverlapsInNode(node: AstNode, accept: ValidationAcceptor): void {
  walkAst(node, (current) => {
    if (!isOverlapExpr(current)) {
      return;
    }

    const left = current.left.ref;
    if (left) {
      const message = validateOverlapEntity(left);
      if (message) {
        accept("error", message, { node: current, property: "left" });
      }
    }

    const right = current.right.ref;
    if (right) {
      const message = validateOverlapEntity(right);
      if (message) {
        accept("error", message, { node: current, property: "right" });
      }
    }
  });
}
