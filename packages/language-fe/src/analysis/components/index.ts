import { ArrayLiteralExpression, CallExpression, Node, ts } from "ts-morph";

import {
  analyzeScene,
  analyzeCarrier,
  analyzeAcquired,
  analyzeDespawned,
  analyzeDropTarget,
} from "@/analysis/components/marker";
import { analyzeScale, analyzePosition, analyzeRotation } from "@/analysis/components/transform";
import {
  analyzeBoxCollider,
  analyzeCapsuleCollider,
  analyzeSphereCollider,
  analyzeCylinderCollider,
} from "@/analysis/components/collider";
import { COMPONENTS_STR } from "@/lib/constants";
import { pushDiagnostic } from "@/lib/diagnostics";
import { ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName } from "@/types/runtime-types";
import { analyzeSpawnOrder } from "@/analysis/components/orderding";
import { analyzeDraggable } from "@/analysis/components/interaction";
import { analyzePath } from "@/analysis/components/pathing";
import { analyzeAudio, analyzePositionalAudio } from "@/analysis/components/audio";
import {
  analyzeCarriedBy,
  analyzeCarrying,
  analyzeFollowsPath,
  analyzeOccupies,
} from "@/analysis/components/relationships";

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
  ["SpawnOrder", analyzeSpawnOrder],
  ["Path", analyzePath],
  ["Audio", analyzeAudio],
  ["PositionalAudio", analyzePositionalAudio],
  ["CarriedBy", analyzeCarriedBy],
  ["Carrying", analyzeCarrying],
  ["FollowsPath", analyzeFollowsPath],
  ["Occupies", analyzeOccupies],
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
