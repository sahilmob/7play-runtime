import { ArrayLiteralExpression, CallExpression, Node, ts } from "ts-morph";

import {
  analyzeBoxCollider,
  analyzeCapsuleCollider,
  analyzeSphereCollider,
  analyzeCylinderCollider,
} from "./collider";
import {
  analyzeScene,
  analyzeCarrier,
  analyzeAcquired,
  analyzeDespawned,
  analyzeDropTarget,
} from "@/analysis/components/marker";
import { analyzeScale, analyzePosition, analyzeRotation } from "@/analysis/components/transform";
import { COMPONENTS_STR } from "@/lib/constants";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName } from "@/types/runtime-types";
import { analyzeDraggable } from "./interaction";

type ComponentAnalyzer = (
  entityName: string,
  node: CallExpression<ts.CallExpression>,
  analysis: ProgramAnalysis,
) => void;

const analyzerMap: Map<ComponentName, ComponentAnalyzer> = new Map([
  ["Position", analyzePosition],
  ["Rotation", analyzeRotation],
  ["Scale", analyzeScale],
  ["Scene", analyzeScene],
  ["Carrier", analyzeCarrier],
  ["Acquired", analyzeAcquired],
  ["Despawned", analyzeDespawned],
  ["DropTarget", analyzeDropTarget],
  ["BoxCollider", analyzeBoxCollider],
  ["CapsuleCollider", analyzeCapsuleCollider],
  ["CylinderCollider", analyzeCylinderCollider],
  ["SphereCollider", analyzeSphereCollider],
  ["Draggable", analyzeDraggable],
]);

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
