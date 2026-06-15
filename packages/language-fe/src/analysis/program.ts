import { Node, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { analyzeEntities } from "@/analysis/entities";
import type { ProgramAnalysis } from "@/types/compile-ctx";
import { TopLevelDeclaration } from "@/types/runtime-types";
import { TOP_LEVEL_DECLARATIONS_STR } from "@/lib/constants";

export const analyzeProgram = (nodes: Node<ts.Node>[], analysis: ProgramAnalysis) => {
  nodes.forEach((n) => {
    if (Node.isVariableStatement(n)) {
      const declarations = n
        .getChildren()
        .filter(Node.isVariableDeclarationList)

        .flatMap((c) => c.getChildren())
        .filter(Node.isSyntaxList)
        .flatMap((c) => c.getChildren())
        .filter(Node.isVariableDeclaration);

      for (const d of declarations) {
        const name = d.getName() as TopLevelDeclaration;
        switch (name) {
          case "entities":
            analysis.topLevelDeclarations.add(name);
            const initializer = d.getInitializer();
            if (!initializer) {
              pushDiagnostic(
                analysis,
                d,
                `Entities declaration should be initialized using an object.`,
              );
              break;
            }
            analyzeEntities(initializer, analysis);
            break;
          case "systems":
            analysis.topLevelDeclarations.add(name);
            break;
          default:
            pushDiagnostic(
              analysis,
              d,
              `Invalid top level declaration. Accepted top-level declarations ${TOP_LEVEL_DECLARATIONS_STR}.`,
            );
            break;
        }
      }
    }
  });
};
