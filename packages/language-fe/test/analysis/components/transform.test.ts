import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components/transform", () => {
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
          "plate1": [Position(1,2,3)],
          "plate2": [Rotation(4,5,6)],
          "plate3": [Scale(7,8,9)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("Rotation")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("Scale")).toBeDefined();
  });

  it("should collect component value", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [Position(1,2,3)],
          "plate2": [Rotation(4,5,6)],
          "plate3": [Scale(7,8,9)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toEqual({
      x: 1,
      y: 2,
      z: 3,
    });
    expect(analysis.componentsByEntityName.get("plate2")?.get("Rotation")).toEqual({
      x: 4,
      y: 5,
      z: 6,
    });
    expect(analysis.componentsByEntityName.get("plate3")?.get("Scale")).toEqual({
      x: 7,
      y: 8,
      z: 9,
    });
  });

  it("should collect component value type mismatch", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [Position("1",2,3)],
          "plate2": [Rotation(true,5,6)],
          "plate3": [Scale("hello",8,9)],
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
      `Invalid Position component argument type in entity plate1. Expected number, got string "1"`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "plate1": [Position(1,2)],
          "plate2": [Rotation(5,6)],
          "plate3": [Scale(8,9)],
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
      "Invalid Position component argument count in entity plate1. Expected 3, got 2.",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });
});
