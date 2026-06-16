import { CallExpression, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";

export const analyzeDraggable = (
  entityName: string,

  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  if (node.getArguments().length > 0) {
    pushDiagnostic(
      analysis,
      node,
      `Expected 0 argument for component Draggable in entity ${entityName}`,
    );
    return;
  }

  analysis.componentsByEntityName.get(entityName)?.set("Draggable", {});
};
