import { ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";

describe("analysis/program", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should collect top-level declarations", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [],
          "plate1": [],
          "plate2": [],
          "plate3": [],
        };
        const systems = {};
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect([...analysis.topLevelDeclarations]).toEqual(["entities", "systems"]);
  });

  it("should report invalid top-level declarations", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [],
          "plate1": [],
          "plate2": [],
          "plate3": [],
        };
        const foo = {};
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid top level declaration. Accepted top-level declarations audio, sprites, models, entities, systems, prefabs.",
    );
  });

  it("should report invalid uninitialized entities", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Entities declaration should be initialized using an object.",
    );
  });
});
