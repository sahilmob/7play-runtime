import { Project, SourceFile, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";
import { Component, ProgramAnalysis } from "@/types/compile-ctx";
import { ComponentName, TopLevelDeclaration } from "@/types/runtime-types";

describe("analysis/components/collider", () => {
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
          "plate1": [BoxCollider(1,2,3)],
          "plate2": [CapsuleCollider(4,5)],
          "plate3": [CylinderCollider(6,7)],
          "plate4": [SphereCollider(8)],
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

    expect(analysis.componentsByEntityName.get("plate1")?.get("BoxCollider")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("CapsuleCollider")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("CylinderCollider")).toBeDefined();
    expect(analysis.componentsByEntityName.get("plate4")?.get("SphereCollider")).toBeDefined();
  });

  it("should collect component value", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [BoxCollider(1,2,3)],
          "plate2": [CapsuleCollider(4,5)],
          "plate3": [CylinderCollider(6,7)],
          "plate4": [SphereCollider(8)],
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

    expect(analysis.componentsByEntityName.get("plate1")?.get("BoxCollider")).toEqual({
      width: 1,
      height: 2,
      depth: 3,
    });
    expect(analysis.componentsByEntityName.get("plate2")?.get("CapsuleCollider")).toEqual({
      radius: 4,
      length: 5,
    });
    expect(analysis.componentsByEntityName.get("plate3")?.get("CylinderCollider")).toEqual({
      radius: 6,
      height: 7,
    });
    expect(analysis.componentsByEntityName.get("plate4")?.get("SphereCollider")).toEqual({
      radius: 8,
    });
  });

  it("should collect component value type mismatch", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "dropZone": [] ,
          "plate1": [BoxCollider("1",2,3)],
          "plate2": [CapsuleCollider("4",5)],
          "plate3": [CylinderCollider("6",7)],
          "plate4": [SphereCollider("8")],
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

    expect(analysis.diagnostics.length).toEqual(4);
    expect(analysis.diagnostics[0].messageText).toEqual(
      `Invalid BoxCollider component argument type in entity plate1. Expected number, got string "1"`,
    );
    expect(analysis.diagnostics[1].messageText).toEqual(
      `Invalid CapsuleCollider component argument type in entity plate2. Expected number, got string "4"`,
    );
    expect(analysis.diagnostics[2].messageText).toEqual(
      `Invalid CylinderCollider component argument type in entity plate3. Expected number, got string "6"`,
    );
    expect(analysis.diagnostics[3].messageText).toEqual(
      `Invalid SphereCollider component argument type in entity plate4. Expected number, got string "8"`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("BoxCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("CapsuleCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("CylinderCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate4")?.get("SphereCollider")).toBeUndefined();
  });

  it("should report invalid component argument count", () => {
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const entities = {
        "plate1": [BoxCollider(1,2)],
        "plate2": [CapsuleCollider(4)],
        "plate3": [CylinderCollider(6)],
        "plate4": [SphereCollider()],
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

    expect(analysis.diagnostics.length).toEqual(4);
    expect(analysis.diagnostics[0].messageText).toEqual(
      "Invalid BoxCollider component argument count in entity plate1. Expected 3, got 2.",
    );

    expect(analysis.diagnostics[1].messageText).toEqual(
      `Invalid CapsuleCollider component argument count in entity plate2. Expected 2, got 1.`,
    );
    expect(analysis.diagnostics[2].messageText).toEqual(
      `Invalid CylinderCollider component argument count in entity plate3. Expected 2, got 1.`,
    );
    expect(analysis.diagnostics[3].messageText).toEqual(
      `Invalid SphereCollider component argument count in entity plate4. Expected 1, got 0.`,
    );
    expect(analysis.componentsByEntityName.get("plate1")?.get("BoxCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate2")?.get("CapsuleCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate3")?.get("CylinderCollider")).toBeUndefined();
    expect(analysis.componentsByEntityName.get("plate4")?.get("SphereCollider")).toBeUndefined();
  });
});
