import { CallExpression, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName } from "@/types/runtime-types";

const analyzeTransformComponent = (
  entityName: string,
  componentName: ComponentName,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  let x: number;
  let y: number;
  let z: number;
  let i = 0;
  const args = node.getArguments();

  if (args.length !== 3) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid ${componentName} component argument count in entity ${entityName}. Expected 3, got ${args.length}.`,
    );
    return;
  }

  for (const a of args) {
    const text = a.getText();
    const actualType = a.getType().getBaseTypeOfLiteralType().getText(a);

    if (actualType !== "number") {
      pushDiagnostic(
        analysis,
        a,
        `Invalid ${componentName} component argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid ${componentName} argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    if (i === 0) {
      x = number;
    } else if (i === 1) {
      y = number;
    } else {
      z = number;
    }

    i++;
  }
  analysis.componentsByEntityName.get(entityName)?.set(componentName, {
    x: x!,
    y: y!,
    z: z!,
  });
};

export const analyzePosition = (
  entityName: string,

  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeTransformComponent(entityName, "Position", node, analysis);
};

export const analyzeRotation = (
  entityName: string,

  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeTransformComponent(entityName, "Rotation", node, analysis);
};

export const analyzeScale = (
  entityName: string,

  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeTransformComponent(entityName, "Scale", node, analysis);
};
