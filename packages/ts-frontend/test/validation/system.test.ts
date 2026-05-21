import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";
import { getDiagnosticSourceText } from "@test/diagnostics";

describe("validation/system", () => {
  it("should reject non-object systems sections through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Type 'number' is not assignable to type",
    );
  });

  it("should reject duplicate systems names through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {},
            move() {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
  });

  it("should reject non-function system values through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: 123
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Type 'number' is not assignable to type",
    );
    expect(getDiagnosticSourceText(result.diagnostics[0])).toContain("move: 123");
  });

  it("should accept method systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              if (state.ready) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject scalar if conditions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              if (1) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.if must be a boolean expression.",
    );
  });

  it("should reject string while conditions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              while ("nope") {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.while must be a boolean expression.",
    );
  });

  it("should accept inferred boolean conditions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              if (1 < 2 && !false) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject scalar state conditions once state categories are known", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            speed: 1
          },
          systems: {
            move() {
              if (state.speed) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.if must be a boolean expression.",
    );
  });

  it("should accept foreign boolean state conditions once categories are known", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {
              state: {
                ready: true
              },
              systems: {
                move() {
                  if (state.ready && worker.state.ready) {
                    moveBy(vec3(1, 0, 0));
                  }
                }
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should accept arrow-function systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: () => {
              moveBy(vec3(1, 0, 0));
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject async systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: async () => {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root.systems.move cannot be async.");
  });

  it("should reject generator systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            *move() {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root.systems.move cannot be a generator.");
  });

  it("should surface unsupported identifiers from system parameters", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move(step) {
              moveBy(step);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move uses unsupported identifier "step".',
    );
  });

  it("should reject unsupported helper calls inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              banana();
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move uses unsupported helper "banana".',
    );
  });

  it("should validate moveBy helper arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              moveBy();
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.moveBy must receive exactly 1 argument.",
    );
  });

  it("should reject scalar expressions where vector expressions are required", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              moveTo(1);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.moveTo argument 1 must be a vector expression.",
    );
  });

  it("should validate vector constructor arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              moveBy(vec3(1, 0));
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.vec3 must receive exactly 3 arguments.",
    );
  });

  it("should validate rotateBy helper arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              rotateBy(1, 2);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.rotateBy must receive exactly 1 argument.",
    );
  });

  it("should reject vector expressions where scalar expressions are required", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              rotateBy(vec3(1, 0, 0));
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.rotateBy argument 1 must be a scalar expression.",
    );
  });

  it("should reject non-state mutations inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              worker.goal = 1;
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move can only mutate state targets.",
    );
  });

  it("should accept state mutations inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {}
          },
          systems: {
            move() {
              state.ready = true;
              worker.state.goal = vec3(1, 0, 0);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject mismatched root state assignment categories", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            ready: true,
            label: "idle",
            speed: 1
          },
          systems: {
            move() {
              state.ready = 1;
              state.label = false;
              state.speed = "fast";
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(3);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.root.state.ready must be a boolean expression.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.systems.move.root.state.label must be a string expression.",
    );
    expect(result.diagnostics[2].messageText).toBe(
      "root.systems.move.root.state.speed must be a scalar expression.",
    );
  });

  it("should reject mismatched foreign state assignment categories", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {
              state: {
                ready: true
              }
            }
          },
          systems: {
            move() {
              worker.state.ready = 1;
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move.worker.state.ready must be a boolean expression.",
    );
  });

  it("should keep undeclared state slots permissive for now", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              state.missing = vec3(1, 0, 0);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject non-const variable declarations inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              let step = 1;
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move only supports const variable declarations.",
    );
  });

  it("should reject unsupported statement kinds inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              return;
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move contains unsupported statement kind "ReturnStatement".',
    );
  });

  it("should allow const locals inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              const step = vec3(1, 0, 0);
              moveBy(step);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should allow local vector bindings in movement helpers", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              const delta = vec3(1, 0, 0);
              moveBy(delta);
              moveTo(delta);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should infer matching ternary vector categories", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            ready: true
          },
          systems: {
            move() {
              const delta = state.ready ? vec3(1, 0, 0) : vec3(0, 0, 0);
              moveBy(delta);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should infer string template expressions for component-backed values", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            color: "red"
          },
          components: {
            tint: {
              color: \`theme-\${state.color}\`
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject unknown standalone identifiers inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              if (ready) {
                moveBy(vec3(1, 0, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move uses unsupported identifier "ready".',
    );
  });

  it("should allow foreign state access chains for known entity bindings", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {}
          },
          systems: {
            move() {
              if (worker.state.ready) {
                state.ready = worker.state.ready;
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject non-state property access on known entity bindings", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {}
          },
          systems: {
            move() {
              if (worker.goal) {
                state.ready = true;
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move can only access entity bindings through ".state".',
    );
  });

  it("should reject foreign state access chains for unknown entity bindings", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              if (worker.state.ready) {
                state.ready = true;
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.move uses unsupported identifier "worker".',
    );
  });

  it("should validate sound helper categories and option categories", () => {
    const result = compileSevenPlayTs(
      `
        const sounds = {
          hum: "./hum.mp3",
          bell: "./bell.mp3"
        };

        const ${ROOT} = {
          state: {
            volume: 0.5,
            looping: true
          },
          systems: {
            audio() {
              const ambience = soundController(hum, {
                volume: state.volume,
                loop: state.looping
              });
              playSoundOnce(bell, {
                speed: 1
              });
              toggleSound(ambience);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject invalid sound helper usage", () => {
    const result = compileSevenPlayTs(
      `
        const sounds = {
          hum: "./hum.mp3"
        };

        const ${ROOT} = {
          systems: {
            audio() {
              const ambience = soundController(hum, {
                volume: "loud"
              });
              toggleSound(hum);
              playSoundOnce(hum, 1);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.audio.soundController.volume must be a scalar expression.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.systems.audio.toggleSound argument 1 must be a soundController expression.",
    );
  });

  it("should validate render targets and component-style overrides", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          boardPixel: {}
        };

        const ${ROOT} = {
          state: {
            ready: true
          },
          children: {
            worker: {}
          },
          systems: {
            draw() {
              render(boardPixel, {
                visible: {
                  visible: state.ready
                }
              });
              render(worker);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should allow pointer vector and scalar access in systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              moveTo(pointer);
              if (pointer.x > 1) {
                moveBy(vec3(0, 1, 0));
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should allow dt as a builtin scalar in systems", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          systems: {
            tick() {
              moveBy(vec3(dt * 2, 0, 0));
              if (dt > 0) {
                log(dt);
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject invalid render targets and overrides", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          boardPixel: {}
        };

        const ${ROOT} = {
          systems: {
            draw() {
              render(1, {
                pos: {
                  pos: 1
                }
              });
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems.draw.render argument 1 must be "prefab" or "entity".',
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.systems.draw.render.pos.pos must be a vector expression.",
    );
  });
});
