import { ArrayLiteralExpression, CallExpression, Node, ts } from "ts-morph";

import { COMPONENTS_STR } from "@/lib/constants";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName } from "@/types/runtime-types";

type ComponentAnalyzer = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => void;

const analyzePosition = (
  entityName: string,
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
      `Invalid Position argument count in entity ${entityName}. Expected 3, got ${args.length}.`,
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
        `Invalid Position argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
      );
      return;
    }

    const number = Number(a.getText());

    if (isNaN(number) || number === undefined) {
      pushDiagnostic(
        analysis,
        a,
        `Invalid Position argument type in entity ${entityName}. Expected number, got ${actualType} ${text}`,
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
  analysis.componentsByEntityName.get(entityName)?.set("Position", {
    x: x!,
    y: y!,
    z: z!,
  });
};

const analyzerMap: Map<ComponentName, ComponentAnalyzer> = new Map([["Position", analyzePosition]]);

export const analyzeComponents = (
  entityName: string,
  components: ArrayLiteralExpression,
  analysis: ProgramAnalysis,
) => {
  analysis.componentsByEntityName.set(entityName, new Map());

  for (const e of components.getElements()) {
    if (Node.isCallExpression(e)) {
      const name = e.getExpression().getText() as ComponentName;
      const analyzer = analyzerMap.get(name);
      if (analyzer) {
        analyzer(entityName, e, analysis);
      } else {
        pushDiagnostic(
          analysis,
          e,
          `${entityName} contains an invalid component: ${name}. Valid component are ${COMPONENTS_STR}.`,
        );
      }
    } else {
      const text = e.getText();
      pushDiagnostic(
        analysis,
        e,
        `${entityName} contains an invalid component: ${text}. Valid component are ${COMPONENTS_STR}.`,
      );
    }
  }
};
