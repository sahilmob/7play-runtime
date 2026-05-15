import type { AstNode, ValidationAcceptor } from "langium";
import { isOverlapExpr } from "@/generated/ast";
import { validateOverlapEntity } from "@/three-d/semantics/overlap";
import type { Lowered3DProgram } from "@/three-d/lowering/types";
import { walkAst } from "@/validation/validation-utils";

export function validateOverlapsInNode(
  node: AstNode,
  accept: ValidationAcceptor,
  loweredProgram?: Lowered3DProgram,
): void {
  walkAst(node, (current) => {
    if (!isOverlapExpr(current)) {
      return;
    }

    const left = current.left.ref;
    if (left) {
      const message = validateOverlapEntity(left, loweredProgram?.entities.get(left));
      if (message) {
        accept("error", message, { node: current, property: "left" });
      }
    }

    const right = current.right.ref;
    if (right) {
      const message = validateOverlapEntity(right, loweredProgram?.entities.get(right));
      if (message) {
        accept("error", message, { node: current, property: "right" });
      }
    }
  });
}
