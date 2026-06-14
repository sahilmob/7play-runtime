import { Project, ts } from "ts-morph";
import { describe, expect, it } from "vitest";

import { analyzeProgram } from "@/analysis/program";

describe("analysis/program", () => {
  it("should collect top-level names", () => {
    const project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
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

    const analysis = analyzeProgram(sourceFile.getStatements(), {
      diagnostics: [],
      sourceFile: sourceFile,
    });

    expect([...analysis.topLevelDeclarations]).toEqual(["entities", "systems"]);
    // expect([...analysis.entityNames]).toEqual(["root", "tree", "worker"]);
    // expect([...analysis.prefabNames]).toEqual(["boardPixel"]);
    // expect([...analysis.soundNames]).toEqual(["hum"]);
    // expect(analysis.entitiesByName.get("root")).toMatchObject({
    //   name: "root",
    //   path: "root",
    //   childNames: ["tree"],
    // });
    // expect(analysis.entitiesByName.get("tree")).toMatchObject({
    //   name: "tree",
    //   path: "root.children.tree",
    //   parentName: "root",
    //   childNames: ["worker"],
    // });
    // expect(analysis.entitiesByName.get("worker")).toMatchObject({
    //   name: "worker",
    //   path: "root.children.tree.children.worker",
    //   parentName: "tree",
    //   childNames: [],
    // });
  });
});
