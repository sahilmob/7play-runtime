import { ArrayLiteralExpression, Node } from "ts-morph";

import { COMPONENTS } from "@/lib/constants";
import { Component } from "@/types/runtime-types";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";

export const analyzeComponents = (
  entityName: string,
  components: ArrayLiteralExpression,
  analysis: ProgramAnalysis,
) => {
  for (const e of components.getElements()) {
    analysis.componentByEntityName.set(entityName, new Set());

    if (Node.isCallExpression(e)) {
      const name = e.getExpression().getText() as Component;
      switch (name) {
        case "Position":
          analysis.componentByEntityName.get(entityName)?.add(name);
          break;
        default:
          pushDiagnostic(
            analysis,
            e,
            `${entityName} contains an invalid component: ${name}. Valid component are ${[...COMPONENTS].join(", ")}.`,
          );
          break;
      }
    } else {
      const text = e.getText();
      pushDiagnostic(
        analysis,
        e,
        `${entityName} contains an invalid component: ${text}. Valid component are ${[...COMPONENTS].join(", ")}.`,
      );
    }
  }
};
