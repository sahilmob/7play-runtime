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
          events: {
            onEnterTree: enter(tree, () => {
              moveTo(vec3(0, 0, 0));
            })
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

    expect(model.root.systems.get("move")?.fn.getBodyText()).toContain("moveBy(vec3(1, 0, 0));");
    expect(model.root.systems.get("pulse")?.fn.getBodyText()).toContain("toggleSound");

    const enterEvent = model.root.events.get("onEnterTree");
    expect(enterEvent?.kind).toBe("enter");
    expect(enterEvent?.targetArgs).toHaveLength(1);
    expect(enterEvent?.targetArgs[0]?.getText()).toBe("tree");
    expect(enterEvent?.callback?.getBodyText()).toContain("moveTo(vec3(0, 0, 0));");

    expect(model.prefabs.has("boardPixel")).toBe(true);
    expect(model.sounds.has("hum")).toBe(true);
    expect(model.root.children.get("tree")?.stateFields.get("speed")?.category).toBe("scalar");
  });
});
