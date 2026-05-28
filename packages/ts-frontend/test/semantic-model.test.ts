import { describe, expect, it } from "vitest";
import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import { buildSemanticProgramModel } from "@/semantic-model";
import { buildSemanticProgram } from "@/semantic-model/program";

describe("semantic-model", () => {
  it("should extract semantic entity sections from TS authoring", () => {
    const project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const prefabs = {
          boardPixel: {
            components: {
              tint: {
                color: "blue"
              }
            }
          }
        };

        const sounds = {
          hum: "./hum.mp3"
        };

        const root = {
          state: {
            ready: true
          },
          components: {
            model: {
              model: "orb"
            },
            visible: {
              visible: state.ready
            }
          },
          onUpdate: {
            move() {
              moveBy(vec3(1, 0, 0));
            },
            pulse: () => {
              toggleSound(soundController(hum));
            }
          },
          onStart: {
            watch(self, world) {
              overlapChanges(tree).subscribe((change) => {
                if (change.added.length > 0) {
                  moveTo(vec3(0, 0, 0));
                }
              });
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
    const semanticProgram = buildSemanticProgram(sourceFile, analysis);
    expect(semanticProgram).toBeDefined();

    const model = buildSemanticProgramModel(semanticProgram!);

    expect(model.root.stateFields.get("ready")?.category).toBe("boolean");
    expect(model.root.components.get("model")?.options.get("model")?.initializer.getText()).toBe(
      '"orb"',
    );
    expect(
      model.root.components.get("visible")?.options.get("visible")?.initializer.getText(),
    ).toBe("state.ready");

    expect(model.root.onUpdate.get("move")?.fn.getBodyText()).toContain("moveBy(vec3(1, 0, 0));");
    expect(model.root.onUpdate.get("pulse")?.fn.getBodyText()).toContain("toggleSound");

    expect(model.root.onStart.get("watch")?.fn.getBodyText()).toContain("overlapChanges(tree)");
    expect(model.root.onStart.get("watch")?.fn.getBodyText()).toContain("moveTo(vec3(0, 0, 0));");

    expect(model.prefabs.has("boardPixel")).toBe(true);
    expect(model.sounds.has("hum")).toBe(true);
    expect(model.root.children.get("tree")?.stateFields.get("speed")?.category).toBe("scalar");
  });
});
