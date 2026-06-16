import { CallExpression, ts, Node } from "ts-morph";

import { getBaseTypeText } from "@/lib/helpers";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";

export const analyzePath = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  const args = node.getArguments();

  if (args.length !== 2) {
    pushDiagnostic(
      analysis,
      node,
      `Invalid Path component argument count in entity ${entityName}. Expected 2, got ${args.length}.`,
    );
    return;
  }

  const [divisionsArg, segmentsArg] = args;

  const divisions = divisionsArg.getText();
  const segments = segmentsArg.getText();

  const actualDivisionType = getBaseTypeText(divisionsArg);

  const actualSegmentsType = getBaseTypeText(segmentsArg);

  if (actualDivisionType !== "number") {
    pushDiagnostic(
      analysis,
      divisionsArg,
      `Invalid Path component argument type in entity ${entityName}. Expected number, got ${actualDivisionType} ${divisions}`,
    );
    return;
  }

  const divisionsNum = Number(divisions);

  if (isNaN(divisionsNum) || divisionsNum === undefined) {
    pushDiagnostic(
      analysis,
      divisionsArg,
      `Invalid Path argument type in entity ${entityName}. Expected number, got ${actualDivisionType} ${divisions}`,
    );
    return;
  }

  if (!Node.isArrayLiteralExpression(segmentsArg)) {
    pushDiagnostic(
      analysis,
      segmentsArg,
      `Invalid Path component argument type in entity ${entityName}. Expected an array, got ${actualSegmentsType} ${segments}`,
    );
    return;
  }

  const validatedSegments: [number, number, number][] = [];
  for (const e of segmentsArg.getElements()) {
    if (!Node.isArrayLiteralExpression(e)) {
      pushDiagnostic(
        analysis,
        e,
        `Invalid Path component segment type in entity ${entityName}. Expected an object, got ${getBaseTypeText(e)} ${e.getText()}`,
      );
      return;
    }

    const elements = e.getElements();

    if (elements.length !== 3) {
      pushDiagnostic(
        analysis,
        e,
        `Invalid Path component segment elements in entity ${entityName}. Expected 3, got ${elements.length}.`,
      );
      return;
    }

    for (const p of elements) {
      if (!Node.isNumericLiteral(p)) {
        pushDiagnostic(
          analysis,
          e,
          `Invalid Path component segment property type in entity ${entityName}. Expected a number, got ${getBaseTypeText(p)} ${p.getText()}`,
        );
        return;
      }
    }

    validatedSegments.push(elements.map((e) => Number(e.getText())) as [number, number, number]);
  }

  analysis.componentsByEntityName.get(entityName)?.set("Path", {
    divisions: divisionsNum,
    segments: validatedSegments,
  });
};
