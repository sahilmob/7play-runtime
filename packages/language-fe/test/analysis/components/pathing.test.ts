import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/components/pathing", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should collect component names", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, [[1,2,3]])],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeDefined();
  });

  it("should collect component value", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, [[1,2,3], [4,5,6]])],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toEqual({
      divisions: 4,
      segments: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    });
  });

  it("should report component value type mismatch", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path("4", [[1,2,3]])],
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
      `Invalid Path component argument type in entity path1. Expected number, got string "4"`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
  });

  it("should report invalid segment argument type", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, "segments")],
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
      `Invalid Path component argument type in entity path1. Expected an array, got string "segments"`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
  });

  it("should report invalid segment entry type", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, [1])],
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
      `Invalid Path component segment type in entity path1. Expected an object, got number 1`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
  });

  it("should report invalid segment element count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, [[1,2]])],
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
      `Invalid Path component segment elements in entity path1. Expected 3, got 2.`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
  });

  it("should report invalid segment property type", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4, [[1, "2" as string, 3]])],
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
      `Invalid Path component segment property type in entity path1. Expected a number, got string "2" as string`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "path1": [Path(4)],
          "path2": [Path(4, [[1,2,3]], 5)],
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
      `Invalid Path component argument count in entity path1. Expected 2, got 1.`,
    );
    expect(analysis.diagnostics[1].messageText).toEqual(
      `Invalid Path component argument count in entity path2. Expected 2, got 3.`,
    );
    expect(analysis.componentsByEntityName.get("path1")?.get("Path")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("path2")?.get("Path")).toBeUndefined();
  });
});
