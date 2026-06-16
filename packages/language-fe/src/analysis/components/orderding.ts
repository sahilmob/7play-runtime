import { CallExpression, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";

export const analyzeSpawnOrder = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();

  if (args.length !== 1) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid SpawnOrder component argument count in entity ${entityName}. Expected 1, got ${args.length}.`,
    );
    return;
  }

  const [arg] = args;

  const text = arg.getText();
  const actualType = arg.getType().getBaseTypeOfLiteralType().getText(arg);

  if (actualType !== "number") {
    pushDiagnostic(
      analysis,
      arg,
      `Invalid SpawnOrder component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
    );
    return;
  }

  const value = Number(arg.getText());

  if (isNaN(value) || value === undefined) {
    pushDiagnostic(
      analysis,
      arg,
      `Invalid SpawnOrder component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
    );
    return;
  }

  analysis.componentsByEntityName.get(entityName)?.set("SpawnOrder", {
    value: value!,
  });
};
