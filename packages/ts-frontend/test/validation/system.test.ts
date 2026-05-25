import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";
import { getDiagnosticSourceText } from "@test/diagnostics";

describe("validation/system", () => {
  it("should reject non-object systems sections through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: 123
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
          onUpdate: {
            move(self, world) {},
            move(self, world) {}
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
          onUpdate: {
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
          onUpdate: {
            move(self, world) {
              if (self.state.ready) {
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
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.if must be a boolean expression.",
    );
  });

  it("should reject string while conditions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.while must be a boolean expression.",
    );
  });

  it("should accept inferred boolean conditions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
          onUpdate: {
            move(self, world) {
              if (self.state.speed) {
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
      "root.onUpdate.move.if must be a boolean expression.",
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
              onUpdate: {
                move(self, world) {
                  if (self.state.ready && world.worker.state.ready) {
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
          onUpdate: {
            move: (self, world) => {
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
          onUpdate: {
            move: async () => {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root.onUpdate.move cannot be async.");
  });

  it("should reject generator systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            *move() {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root.onUpdate.move cannot be a generator.");
  });

  it("should surface unsupported identifiers from system parameters", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(step) {
              moveBy(vec3(1, 0, 0));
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
      "root.onUpdate.move must declare exactly 2 parameters: (self, world).",
    );
  });

  it("should reject unsupported helper calls inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      'root.onUpdate.move uses unsupported helper "banana".',
    );
  });

  it("should validate moveBy helper arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.moveBy must receive exactly 1 argument.",
    );
  });

  it("should reject direct state access on maybe-absent raycast targets", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            target: {
              state: {
                ready: true
              },
              components: {
                raycastable: {}
              }
            },
            runner: {
              onUpdate: {
                move(self, world) {
                  const hits = raycast({
                    origin: vec3(0, 0, 0),
                    direction: vec3(1, 0, 0),
                  });
                  const firstHit = hits[0];
                  const target = firstHit.target;
                  log(target.state.ready);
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

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.runner.onUpdate.move cannot access maybe-absent entity bindings directly.",
    );
  });

  it("should allow collection item aliases to expose state and helper boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          cell: {
            state: {
              goal: 0
            }
          }
        };

        const ${ROOT} = {
          children: {
            board: {
              children: {
                cells: collection(prefabs.cell, {
                  from: map(range(1), (_item, index) => ({
                    pos: vec3(index, 0, 0),
                    goal: index
                  }))
                })
              },
              onUpdate: {
                update(self, world) {
                  const cell = world.cells[0];
                  log(cell.state.goal);
                  cell.state.goal = 3;
                  destroy(cell);
                  deactivate(cell);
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

  it("should allow named world entity aliases to expose state and helper boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {
              state: {
                goal: 0
              }
            },
            runner: {
              onUpdate: {
                update(self, world) {
                  const worker = world.worker;
                  log(worker.state.goal);
                  worker.state.goal = 3;
                  destroy(worker);
                  deactivate(worker);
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

  it("should reject scalar expressions where vector expressions are required", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.moveTo argument 1 must be a vector expression.",
    );
  });

  it("should validate vector constructor arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.vec3 must receive exactly 3 arguments.",
    );
  });

  it("should validate rotateBy helper arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.rotateBy must receive exactly 1 argument.",
    );
  });

  it("should reject vector expressions where scalar expressions are required", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move.rotateBy argument 1 must be a scalar expression.",
    );
  });

  it("should validate rotateTo helper arity and scalar type", () => {
    const arityResult = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              rotateTo();
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(arityResult.diagnostics).toHaveLength(1);
    expect(arityResult.diagnostics[0].messageText).toBe(
      "root.onUpdate.move.rotateTo must receive exactly 1 argument.",
    );

    const typeResult = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              rotateTo(vec3(1, 0, 0));
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(typeResult.diagnostics).toHaveLength(1);
    expect(typeResult.diagnostics[0].messageText).toBe(
      "root.onUpdate.move.rotateTo argument 1 must be a scalar expression.",
    );
  });

  it("should reject non-state mutations inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move can only mutate state targets.",
    );
  });

  it("should accept state mutations inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {}
          },
          onUpdate: {
            move(self, world) {
              self.state.ready = true;
              world.worker.state.goal = vec3(1, 0, 0);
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

  it("should accept structured state locals and nested collection mutation", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            plates: [
              { active: false, progress: 0 },
              { active: false, progress: 0 }
            ]
          },
          onUpdate: {
            move(self, world) {
              const plates = self.state.plates;
              const plate = plates[0];
              plate.active = true;
              plate.progress = plate.progress + 1;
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
          onUpdate: {
            move(self, world) {
              self.state.ready = 1;
              self.state.label = false;
              self.state.speed = "fast";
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
      "root.onUpdate.move.root.state.ready must be a boolean expression.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.onUpdate.move.root.state.label must be a string expression.",
    );
    expect(result.diagnostics[2].messageText).toBe(
      "root.onUpdate.move.root.state.speed must be a scalar expression.",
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
          onUpdate: {
            move(self, world) {
              world.worker.state.ready = 1;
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
      "root.onUpdate.move.worker.state.ready must be a boolean expression.",
    );
  });

  it("should keep undeclared state slots permissive for now", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              self.state.missing = vec3(1, 0, 0);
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
          onUpdate: {
            move(self, world) {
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
      "root.onUpdate.move only supports const variable declarations.",
    );
  });

  it("should reject unsupported statement kinds inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
      'root.onUpdate.move contains unsupported statement kind "ReturnStatement".',
    );
  });

  it("should allow const locals inside systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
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
          onUpdate: {
            move(self, world) {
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
          onUpdate: {
            move(self, world) {
              const delta = self.state.ready ? vec3(1, 0, 0) : vec3(0, 0, 0);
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
          onUpdate: {
            move(self, world) {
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
      'root.onUpdate.move uses unsupported identifier "ready".',
    );
  });

  it("should allow foreign state access chains for known entity bindings", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {}
          },
          onUpdate: {
            move(self, world) {
              if (world.worker.state.ready) {
                self.state.ready = world.worker.state.ready;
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
          onUpdate: {
            move(self, world) {
              if (worker.goal) {
                self.state.ready = true;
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
      'root.onUpdate.move can only access entity bindings through ".state".',
    );
  });

  it("should reject foreign state access chains for unknown entity bindings", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              if (world.worker.state.ready) {
                self.state.ready = true;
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
      'root.onUpdate.move can only access world entity bindings through "world.<entity>.state".',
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
          onUpdate: {
            audio(self, world) {
              const ambience = soundController(hum, {
                volume: self.state.volume,
                loop: self.state.looping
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
          onUpdate: {
            audio(self, world) {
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
      "root.onUpdate.audio.soundController.volume must be a scalar expression.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.onUpdate.audio.toggleSound argument 1 must be a soundController expression.",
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
          onUpdate: {
            draw(self, world) {
              render(boardPixel, {
                visible: {
                  visible: self.state.ready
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
          onUpdate: {
            move(self, world) {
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
          onUpdate: {
            tick(self, world) {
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
          onUpdate: {
            draw(self, world) {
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
      'root.onUpdate.draw.render argument 1 must be "prefab" or "entity".',
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.onUpdate.draw.render.pos.pos must be a vector expression.",
    );
  });

  it("should reject object spread syntax in function bodies", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            plates: [
              { active: false, progress: 0 }
            ]
          },
          onUpdate: {
            move(self, world) {
              const plates = self.state.plates;
              plates[0] = {
                ...plates[0],
                active: true,
              };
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
      "root.onUpdate.move does not support object spread syntax in function bodies; object replacement merges existing fields implicitly.",
    );
  });
});
