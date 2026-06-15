import { beforeEach, describe, expect, it } from "vitest";
import { Project, SourceFile, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import { ProgramAnalysis } from "@/types/compile-ctx";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/program", () => {
  let project: Project;
  let runtimeTypes: SourceFile;
  beforeEach(() => {
    project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    runtimeTypes = project.createSourceFile("types.ts", rawRuntimeTypes, {
      overwrite: true,
    });
  });

  it("should collect top-level declarations", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      diagnostics: [],
      entitiesNames: new Set(),
      topLevelDeclarations: new Set(),
      componentByEntityName: new Map(),
    } satisfies ProgramAnalysis;

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect([...analysis.topLevelDeclarations]).toEqual(["entities", "systems"]);
  });

  it("should report invalid top-level declarations", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentByEntityName: new Map<string, Set<string>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid top level declaration. Accepted top-level declarations audio, sprites, models, entities, systems, prefabs.",
    );
  });

  it("should report invalid uninitialized entities", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      sourceFile: sourceFile as SourceFile,
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentByEntityName: new Map<string, Set<string>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Entities declaration should be initialized using an object.",
    );
  });
});
