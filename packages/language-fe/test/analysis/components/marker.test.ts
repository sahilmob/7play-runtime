import { Project, SourceFile, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";
import { Component, ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/components/marker", () => {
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

    const analysis = {
      project,
      runtimeTypes,
      diagnostics: [],
      entitiesNames: new Set(),
      topLevelDeclarations: new Set(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    } satisfies ProgramAnalysis;

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("plate1")?.get("Carrier")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("Acquired")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("Despawned")).toBeDefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(3);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Expected 0 argument for component Carrier in entity plate1",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });

  it("should report scene marker assignment", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Scene is a reserved component name for the actual scene and can't be assigned to any entity. Assigned to plate1",
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toBeUndefined();
  });
});
