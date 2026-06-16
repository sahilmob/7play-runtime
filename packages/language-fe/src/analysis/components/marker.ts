import { CallExpression, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { MarkerComponentName } from "@/types/runtime-types";

const analyzeMarker = <Name extends MarkerComponentName>(
  entityName: string,
  componentName: Name,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  if (node.getArguments().length > 0) {
    pushDiagnostic(
      analysis,
      node,
      `Expected 0 argument for component ${componentName} in entity ${entityName}`,
    );
    return;
  }

  analysis.componentsByEntityName.get(entityName)?.set(componentName, {});
};

export const analyzeCarrier = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeMarker(entityName, "Carrier", node, analysis);
};

export const analyzeAcquired = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeMarker(entityName, "Acquired", node, analysis);
};

export const analyzeDespawned = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeMarker(entityName, "Despawned", node, analysis);
};

export const analyzeDropTarget = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  analyzeMarker(entityName, "DropTarget", node, analysis);
};

export const analyzeScene = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => {
  pushDiagnostic(
    analysis,
    node,
    `Scene is a reserved component name for the actual scene and can't be assigned to any entity. Assigned to ${entityName}`,
  );
};
