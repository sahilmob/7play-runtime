import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components/marker", () => {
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
          "plate1": [Carrier()],
          "plate2": [Acquired()],
          "plate3": [Despawned()],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("Carrier")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("Acquired")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("Despawned")).toBeDefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
        "plate1": [Carrier(1)],
        "plate2": [Acquired(2)],
        "plate3": [Despawned(3)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(3);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Expected 0 argument for component Carrier in entity plate1",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });

  it("should report scene marker assignment", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
        "plate1": [Scene()],
        "plate2": [Acquired()],
        "plate3": [Despawned()],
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
      "Scene is a reserved component name for the actual scene and can't be assigned to any entity. Assigned to plate1",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });
});
