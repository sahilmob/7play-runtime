import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { COMPONENTS_STR } from "@/lib/constants";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should preserve valid collected components when another component is invalid", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "plate1": [Position(1,2,3), Foo()],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toEqual({
      x: 1,
      y: 2,
      z: 3,
    });
  });

  it("should report invalid component calls", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [Foo(1,2,3)],
          "plate2": [],
          "plate3": [],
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
      `plate1 contains an invalid component: Foo. Valid component are ${COMPONENTS_STR}.`,
    );
  });

  it("should report invalid components", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [1],
          "plate2": [],
          "plate3": [],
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
      `plate1 contains an invalid component: 1. Valid component are ${COMPONENTS_STR}.`,
    );
  });
});
