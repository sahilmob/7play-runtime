import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components/interaction", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should collect component names", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [Draggable()],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("Draggable")).toBeDefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
        "plate1": [Draggable(1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Expected 0 argument for component Draggable in entity plate1",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Draggable")).toBeUndefined();
  });
});
