import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components/ordering", () => {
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
          "plate1": [SpawnOrder(1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toBeDefined();
  });

  it("should collect component value", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [SpawnOrder(1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toEqual({
      value: 1,
    });
  });

  it("should collect component value type mismatch", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [SpawnOrder("1")],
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
      `Invalid SpawnOrder component argument type in entity plate1. Expected number, got string "1"`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toBeUndefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
        "plate1": [SpawnOrder(1,2)],
        "plate2": [SpawnOrder()],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(2);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid SpawnOrder component argument count in entity plate1. Expected 1, got 2.",
    );

    expect(analysis.diagnostics[1].messageText).toEqual(
      `Invalid SpawnOrder component argument count in entity plate2. Expected 1, got 0.`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("SpawnOrder")).toBeUndefined();
  });
});
