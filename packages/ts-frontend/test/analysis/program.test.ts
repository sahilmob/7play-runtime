import { describe, expect, it } from "vitest";
import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";

describe("analysis/program", () => {
  it("should collect top-level names and nested entity names", () => {
    const project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const root = {
          onStart: {
            watch(self, world) {
              overlapChanges(tree).subscribe((change) => {});
            }
          },
          children: {
            tree: {
              children: {
                worker: {}
              }
            }
          }
        };

        const models = {};
        const prefabs = {
          boardPixel: {}
        };
        const sounds = {
          hum: "./hum.mp3"
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const analysis = analyzeProgram(sourceFile.getStatements());

    expect([...analysis.topLevelNames]).toEqual(["root", "models", "prefabs", "sounds"]);
    expect([...analysis.entityNames]).toEqual(["root", "tree", "worker"]);
    expect([...analysis.prefabNames]).toEqual(["boardPixel"]);
    expect([...analysis.soundNames]).toEqual(["hum"]);
    expect(analysis.entitiesByName.get("root")).toMatchObject({
      name: "root",
      path: "root",
      childNames: ["tree"],
    });
    expect(analysis.entitiesByName.get("tree")).toMatchObject({
      name: "tree",
      path: "root.children.tree",
      parentName: "root",
      childNames: ["worker"],
    });
    expect(analysis.entitiesByName.get("worker")).toMatchObject({
      name: "worker",
      path: "root.children.tree.children.worker",
      parentName: "tree",
      childNames: [],
    });
  });
});
