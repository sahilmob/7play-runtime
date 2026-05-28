import { describe, expect, it } from "vitest";
import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import { buildSemanticProgram } from "@/semantic-model/program";

describe("semantic-program", () => {
  it("should build a TS-native semantic program from authored declarations", () => {
    const project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const models = {
          orb: "./orb.glb"
        };

        const sounds = {
          hum: "./hum.mp3",
          bell: "./bell.mp3"
        };

        const prefabs = {
          boardPixel: {
            components: {
              tint: {
                color: "blue"
              }
            }
          }
        };

        const root = {
          state: {
            ready: true
          },
          components: {
            model: {
              model: orb
            }
          },
          onUpdate: {
            move(self, world) {
              if (self.state.ready) {
                moveBy(vec3(1, 0, 0));
              }
            }
          },
          onStart: {
            watch(self, world) {
              overlapChanges(tree).subscribe((change) => {});
            }
          },
          children: {
            tree: {
              state: {
                speed: 1
              }
            }
          }
        };
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const analysis = analyzeProgram(sourceFile.getStatements());
    const program = buildSemanticProgram(sourceFile, analysis);

    expect(program).toBeDefined();
    expect(program?.root.name).toBe("root");
    expect(program?.root.sections.state?.getText()).toContain("ready: true");
    expect(program?.root.sections.components?.getText()).toContain("model");
    expect(program?.root.sections.onUpdate?.getText()).toContain("move(self, world)");
    expect(program?.root.sections.onStart?.getText()).toContain("watch(self, world)");
    expect(program?.root.stateFields.get("ready")).toBe("boolean");

    expect(program?.prefabs.has("boardPixel")).toBe(true);
    expect(program?.models.get("orb")?.property.getInitializer()?.getText()).toBe('"./orb.glb"');
    expect(program?.sounds.has("hum")).toBe(true);

    const tree = program?.root.children.get("tree");
    expect(tree?.path).toBe("root.children.tree");
    expect(tree?.parent?.name).toBe("root");
    expect(tree?.stateFields.get("speed")).toBe("scalar");
  });
});
