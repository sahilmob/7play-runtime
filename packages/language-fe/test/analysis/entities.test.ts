import { beforeEach, describe, expect, it } from "vitest";
import { Project, SourceFile, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import { ProgramAnalysis } from "@/types/compile-ctx";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/entities", () => {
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
  it("should collect entities names", () => {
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

    expect([...analysis.entitiesNames]).toEqual(["dropZone", "plate1", "plate2", "plate3"]);
  });

  it("should report uninitialized entity", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": ,
          "plate1": [],
          "plate2": [],
          "plate3": [],
        };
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
      "Entity dropZone must be initialized with an array of components.",
    );
  });

  it("should report invalid entity initialization", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": 1,
          "plate1": [],
          "plate2": [],
          "plate3": [],
        };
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
      "Entity dropZone must be initialized with an array of components.",
    );
  });
});
