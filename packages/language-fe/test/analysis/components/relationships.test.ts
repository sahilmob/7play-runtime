import { Project, ts } from "ts-morph";
import { beforeEach, describe, expect, it } from "vitest";

import { createAnalysis } from "@test/helpers";
import { analyzeProgram } from "@/analysis/program";
import rawRuntimeTypes from "@/types/runtime-types?raw";
import { RUNTIME_TYPES_FILE_NAME } from "@/lib/constants";

describe("analysis/components/relationships", () => {
  let analysis: ReturnType<typeof createAnalysis>;

  beforeEach(() => {
    analysis = createAnalysis();
  });

  it("should collect component names", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "crate": [CarriedBy(player), Occupies(slot)],
          "player": [Carrying([crate])],
          "enemy": [FollowsPath(path1, 2)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("crate")?.get("CarriedBy")).toBeDefined();
    expect(analysis.componentsByEntityName.get("crate")?.get("Occupies")).toBeDefined();
    expect(analysis.componentsByEntityName.get("player")?.get("Carrying")).toBeDefined();
    expect(analysis.componentsByEntityName.get("enemy")?.get("FollowsPath")).toBeDefined();
  });

  it("should collect component values", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "crate": [CarriedBy(player, 1, 2, 3), Occupies(slot)],
          "player": [Carrying([crate, key])],
          "enemy": [FollowsPath(path1, 5, true, 6)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("crate")?.get("CarriedBy")).toEqual({
      carrier: "player",
      offsetX: 1,
      offsetY: 2,
      offsetZ: 3,
    });
    expect(analysis.componentsByEntityName.get("player")?.get("Carrying")).toEqual({
      carried: ["crate", "key"],
    });
    expect(analysis.componentsByEntityName.get("enemy")?.get("FollowsPath")).toEqual({
      pathId: "path1",
      speed: 5,
      orientToPath: true,
      lookAhead: 6,
    });
    expect(analysis.componentsByEntityName.get("crate")?.get("Occupies")).toEqual({
      occupied: "slot",
    });
  });

  it("should collect default relationship component values", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "crate": [CarriedBy(player)],
          "enemy": [FollowsPath(path1, 5)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.componentsByEntityName.get("crate")?.get("CarriedBy")).toEqual({
      carrier: "player",
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
    });
    expect(analysis.componentsByEntityName.get("enemy")?.get("FollowsPath")).toEqual({
      pathId: "path1",
      speed: 5,
      orientToPath: false,
      lookAhead: 0,
    });
  });

  it("should report invalid relationship component argument counts", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "crate": [CarriedBy()],
          "crate2": [CarriedBy(player, 1, 2, 3, 4)],
          "player": [Carrying([crate], [key])],
          "enemy": [FollowsPath(path1)],
          "enemy2": [FollowsPath(path1, 2, false, 3, 4)],
          "crate3": [Occupies()],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.map((diagnostic) => diagnostic.messageText)).toEqual([
      "Invalid CarriedBy component argument count in entity crate. Expected 1-4, got 0.",
      "Invalid CarriedBy component argument count in entity crate2. Expected 1-4, got 5.",
      "Invalid Carrying component argument count in entity player. Expected 1, got 2.",
      "Invalid FollowsPath component argument count in entity enemy. Expected 2-4, got 1.",
      "Invalid FollowsPath component argument count in entity enemy2. Expected 2-4, got 5.",
      "Invalid Occupies component argument count in entity crate3. Expected 1, got 0.",
    ]);
  });

  it("should report invalid relationship component argument types", () => {
    const sourceFile = analysis.project.createSourceFile(
      "playable.sp",
      `
        const entities = {
          "crate": [CarriedBy("player")],
          "crate2": [CarriedBy(player, "1")],
          "crate3": [CarriedBy(player, 1, "2")],
          "crate4": [CarriedBy(player, 1, 2, "3")],
          "player": [Carrying(crate)],
          "player2": [Carrying([crate, "key"])],
          "enemy": [FollowsPath("path", 2)],
          "enemy2": [FollowsPath(path1, "2")],
          "enemy3": [FollowsPath(path1, 2, "false")],
          "enemy4": [FollowsPath(path1, 2, false, "3")],
          "crate5": [Occupies(1)],
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    analyzeProgram(sourceFile.getStatements(), analysis);

    expect(analysis.diagnostics.map((diagnostic) => diagnostic.messageText)).toEqual([
      "Invalid CarriedBy component carrier type in entity crate. Expected entity id (identifier), got string.",
      "Invalid CarriedBy component offsetX argument entity crate2. Expected number, got string.",
      "Invalid CarriedBy component offsetY argument entity crate3. Expected number, got string.",
      "Invalid CarriedBy component offsetZ argument entity crate4. Expected number, got string.",
      "Invalid Carrying component carried argument type in entity player. Expected array of entity ids, got any.",
      "Invalid Carrying component carried item type in entity player2. Expected entity id (identifier), got string.",
      "Invalid FollowsPath component path type in entity enemy. Expected path id (number or identifier), got string.",
      "Invalid FollowsPath component speed argument entity enemy2. Expected number, got string.",
      "Invalid FollowsPath component orientToPath argument entity enemy3. Expected boolean, got string.",
      "Invalid FollowsPath component lookAhead argument entity enemy4. Expected number, got string.",
      "Invalid Occupies component Occupied argument type in entity crate5. Expected entity id (identifier), got number.",
    ]);
  });

  it("should typecheck relationship component factory args", () => {
    const project = new Project({
      compilerOptions: {
        lib: ["lib.es2022.d.ts"],
      },
      skipAddingFilesFromTsConfig: true,
    });
    project.createSourceFile(RUNTIME_TYPES_FILE_NAME, rawRuntimeTypes, {
      overwrite: true,
    });
    project.resolveSourceFileDependencies();

    const sourceFile = project.createSourceFile(
      "typecheck.ts",
      `
        const player = 1;
        const crate = 2;
        const key = 3;
        const slot = 4;
        const path1 = 1;
        CarriedBy(player);
        CarriedBy(player, 2);
        CarriedBy(player, 2, 3);
        CarriedBy(player, 2, 3, 4);
        Carrying([crate, key]);
        FollowsPath(path1, 2);
        FollowsPath(path1, 2, true);
        FollowsPath(path1, 2, true, 3);
        FollowsPath(1, 2);
        Occupies(slot);
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const diagnostics = sourceFile.getPreEmitDiagnostics();

    expect(diagnostics.map((diagnostic) => diagnostic.getMessageText())).toEqual([]);
  });
});
