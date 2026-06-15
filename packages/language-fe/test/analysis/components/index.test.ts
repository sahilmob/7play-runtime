import { Project, SourceFile, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { Component } from "@/types/compile-ctx";
import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { COMPONENTS_STR, RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";
import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/components", () => {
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

  it("should preserve valid collected components when another component is invalid", () => {
    const sourceFile = project.createSourceFile(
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
    expect(analysis.componentsByEntityName.get("plate1")?.get("Position")).toEqual({
      x: 1,
      y: 2,
      z: 3,
    });
  });

  it("should report invalid component calls", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      sourceFile: sourceFile as SourceFile,
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      `plate1 contains an invalid component: Foo. Valid component are ${COMPONENTS_STR}.`,
    );
  });

  it("should report invalid components", () => {
    const sourceFile = project.createSourceFile(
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

    const analysis = {
      project,
      runtimeTypes,
      entitiesNames: new Set<string>(),
      diagnostics: [] as ts.Diagnostic[],
      sourceFile: sourceFile as SourceFile,
      topLevelDeclarations: new Set<TopLevelDeclaration>(),
      componentsByEntityName: new Map<string, Map<ComponentName, Component>>(),
    };

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.length).toEqual(1);
    expect(analysis.diagnostics[0].messageText).toEqual(
      `plate1 contains an invalid component: 1. Valid component are ${COMPONENTS_STR}.`,
    );
  });
});
