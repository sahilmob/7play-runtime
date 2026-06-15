import { Expression, Node, ts } from "ts-morph";

import { getCleanNodeName } from "@/lib/helpers";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { analyzeComponents } from "@/analysis/components";

export const analyzeEntities = (
  initializer: Expression<ts.Expression>,
  analysis: ProgramAnalysis,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    pushDiagnostic(analysis, initializer, `Entities initializer must be an object.`);
    return;
  }

  for (const p of initializer.getProperties()) {
    if (Node.isPropertyAssignment(p)) {
      const name = getCleanNodeName(p.getNameNode());

      const initializer = p.getInitializer();

      if (!initializer || !Node.isArrayLiteralExpression(initializer)) {
        pushDiagnostic(
          analysis,
          p,
          `Entity ${name} must be initialized with an array of components.`,
        );
        continue;
      }

      analysis.entitiesNames.add(name);
      analyzeComponents(name, initializer, analysis);
    } else {
      // Is this case even possible?
    }
  }
};
