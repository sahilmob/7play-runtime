import { Node, ts } from "ts-morph";

import { pushDiagnostic } from "@/lib/diagnostics";
import { DiagnosticCtx } from "@/types/diagnostics";
import { TOP_LEVEL_DECLARATIONS } from "@/lib/constants";
import type { ProgramAnalysis } from "@/types/compile-ctx";
import { TopLevelDeclarations } from "@/types/runtime-types";

export const analyzeProgram = (nodes: Node<ts.Node>[], ctx: DiagnosticCtx) => {
  const analysis = {
    entitiesNames: new Set(),
    topLevelDeclarations: new Set(),
    componentByEntityName: new Map(),
  } satisfies ProgramAnalysis;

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
        const name = d.getName() as TopLevelDeclarations;
        switch (name) {
          case "entities":
            analysis.componentByEntityName.set(name, new Set());
            break;
          case "systems":
            break;
          default:
            pushDiagnostic(
              ctx,
              d,
              `Invalid top level declaration. Accepted top-level declarations ${[...TOP_LEVEL_DECLARATIONS].join(", ")}.`,
            );
            break;
        }
        analysis.topLevelDeclarations.add(name);
      }
    }
  });

  return analysis;
};
