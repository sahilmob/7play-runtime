import { Project, SourceFile, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";
import { Component, ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/components/ordering", () => {
  let project: Project;
  let runtimeTypes: SourceFile;
  beforeEach(() => {
    project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    runtimeTypes = project.createSourceFile(RUNTIME_TYPES_FILE_NAME, rawRuntimeTypes, {
      overwrite: true,
    });
    project.resolveSourceFileDependencies();
  });
  it("should collect component names", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      diagnostics: [],
      entitiesNames: new Set(),
      topLevelDeclarations: new Set(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    } satisfies ProgramAnalysis;

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toBeDefined();
  });

  it("should collect component value", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      diagnostics: [],
      entitiesNames: new Set(),
      topLevelDeclarations: new Set(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    } satisfies ProgramAnalysis;

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toEqual({
      value: 1,
    });
  });

  it("should collect component value type mismatch", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set(),
      diagnostics: [] as ts.Diagnostic[],
      topLevelDeclarations: new Set(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    } satisfies ProgramAnalysis;

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      `Invalid SpawnOrder component argument type in entity plate1. Expected number, got string "1"`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("SpawnOrder")).toBeUndefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    };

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
