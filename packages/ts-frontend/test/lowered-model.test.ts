import { describe, expect, it } from "vitest";
import { Project, ts } from "ts-morph";

import { analyzeProgram } from "@/analysis/program";
import { buildLoweredProgramModel } from "@/lowered-model";
import { buildSemanticProgramModel } from "@/semantic-model";
import { buildSemanticProgram } from "@/semantic-model/program";

describe("lowered-model", () => {
  it("should lower semantic entities into frontend-owned runtime-oriented features", () => {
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
          hum: "./hum.mp3"
        };

        const config = {
          background: "linen",
          space: "world3d"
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
          components: {
            animate: {
              clip: "idle"
            },
            draggable: {},
            joystick: {
              speed: 1
            },
            model: {
              model: "orb"
            },
            pos: {
              pos: vec3(0, 0, 0)
            },
            rotate: {
              rotation: vec3(0, 0, 0)
            },
            scale: {
              scalar: 2
            },
            visible: {
              visible: true
            }
          },
          onStart: {
            watch(self, world) {
              observe(fromEvent("pointerdown"), (_event) => {
                if (hitsPointer(self)) {
                  moveTo(vec3(0, 0, 0));
                }
              });
            }
          },
          onUpdate: {
            move(self, world) {
              moveBy(vec3(1, 0, 0));
            }
          },
          children: {
            tree: {
              components: {
                droppable: {}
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

    const semanticModel = buildSemanticProgramModel(semanticProgram!);
    const lowered = buildLoweredProgramModel(semanticModel);

    expect(lowered.root.features.transforms).toEqual({
      pos: true,
      rotate: true,
      scale: true,
    });
    expect(lowered.root.features.canonicalStateBindings).toEqual({
      dragActive: undefined,
      joystickActive: undefined,
    });
    expect(lowered.root.features.interactions).toEqual({
      animation: true,
      dragSource: true,
      dropTarget: false,
      joystick: true,
      hasPointerTargetEvents: false,
    });
    expect(lowered.root.features.render).toEqual({
      model: true,
      raycastable: false,
      sprite: false,
      tint: false,
      visible: true,
    });

    expect(lowered.features).toEqual(
      expect.objectContaining({
        animation: true,
        drag: true,
        fsm: false,
        joystick: true,
        model: true,
        motion: true,
        pathFollow: false,
        raycast: false,
        repeatedRender: false,
        sound: true,
        sprite: false,
        tint: true,
        transformWrites: true,
        pointer: true,
        touch: false,
        overlap: false,
      }),
    );

    expect(lowered.config).toEqual({
      background: { kind: "string-literal", value: "linen" },
      space: { kind: "string-literal", value: "world3d" },
    });

    expect(lowered.prefabs.get("boardPixel")?.features.render.tint).toBe(true);
    expect(lowered.root.children.get("tree")?.features.interactions.dropTarget).toBe(true);
    expect(lowered.root.onUpdate).toHaveLength(1);
    expect(lowered.root.onStart).toHaveLength(1);
    expect(lowered.root.onUpdate[0]?.operations.map((operation) => operation.kind)).toEqual([
      "helper-call",
    ]);
    expect(lowered.root.onUpdate[0]?.operations[0]).toMatchObject({
      kind: "helper-call",
      helper: "moveBy",
    });
    expect(lowered.root.onStart[0]?.operations[0]).toMatchObject({
      kind: "helper-call",
      helper: "observe",
    });
  });

  it("should lower spatial profile config values", () => {
    const project = new Project({
      skipAddingFilesFromTsConfig: true,
    });
    const sourceFile = project.createSourceFile(
      "playable.sp",
      `
        const config = {
          background: "black",
          space: "board2d"
        };

        const root = {};
      `,
      {
        scriptKind: ts.ScriptKind.TS,
        overwrite: true,
      },
    );

    const analysis = analyzeProgram(sourceFile.getStatements());
    const semanticProgram = buildSemanticProgram(sourceFile, analysis);
    expect(semanticProgram).toBeDefined();

    const semanticModel = buildSemanticProgramModel(semanticProgram!);
    const lowered = buildLoweredProgramModel(semanticModel);

    expect(lowered.config).toEqual({
      background: { kind: "string-literal", value: "black" },
      space: { kind: "string-literal", value: "board2d" },
    });
  });
});
