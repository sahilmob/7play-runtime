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

  it("should reject collection item alias state mutation while keeping helper access", () => {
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

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.board.onUpdate.update cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
  });

  it("should reject named world entity alias state mutation while keeping helper access", () => {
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

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.runner.onUpdate.update cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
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
      "root.onUpdate.move cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
  });

  it("should accept direct FSM context access and observation", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            context: {
              ready: false,
              label: "idle"
            },
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                self.fsm.context.ready.subscribe((ready) => {
                  if (!ready) {
                    self.fsm.context.ready = true;
                    self.fsm.context.label = "active";
                  }
                });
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

  it("should reject direct foreign FSM context writes", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            context: {
              nextGoal: 0
            },
            states: {
              idle: {
                START: "active"
              },
              active: {}
            }
          },
          children: {
            worker: {
              fsm: {
                context: {
                  ready: false
                },
                initial: "idle",
                states: {
                  idle: {}
                }
              }
            },
            manager: {
              onUpdate: {
                tick(self, world) {
                  world.worker.fsm.context.ready = true;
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
    expect(String(result.diagnostics[0].messageText)).toContain(
      "cannot directly mutate foreign entity state",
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

  it("should reject the removed pointer global in systems", () => {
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

    expect(result.diagnostics.map((diagnostic) => String(diagnostic.messageText))).toEqual(
      expect.arrayContaining(['root.onUpdate.move uses unsupported identifier "pointer".']),
    );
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

  it("should reject render overrides for components not declared on the target entity", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          pixel: {
            components: {
              tint: {
                color: "#fff"
              }
            }
          }
        };

        const ${ROOT} = {
          onUpdate: {
            draw(self, world) {
              render(prefabs.pixel, {
                pos: {
                  pos: vec3(0, 0, 0)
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

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.onUpdate.draw.render.pos does not exist on the target.",
    );
  });

  it("should reject spawn overrides for properties not declared on the prefab", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {
            state: {
              endX: 0
            },
            components: {
              tint: {
                color: "#fff"
              }
            }
          }
        };

        const ${ROOT} = {
          onUpdate: {
            draw(self, world) {
              spawn(prefabs.tracer, {
                state: {
                  startX: 0
                },
                pos: {
                  pos: vec3(0, 0, 0)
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
      "root.onUpdate.draw.spawn.state.startX does not exist on the target.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.onUpdate.draw.spawn.pos does not exist on the target.",
    );
  });

  it("should accept spawn overrides for declared follow and text components", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          label: {
            components: {
              text: {
                value: "idle",
                color: "#fff",
                fontSize: 16,
                align: "left"
              },
              follow: {
                target: self
              }
            }
          }
        };

        const ${ROOT} = {
          onUpdate: {
            draw(self, world) {
              spawn(prefabs.label, {
                text: {
                  value: "go",
                  color: "#0f0",
                  fontSize: 20,
                  align: "center"
                },
                follow: {
                  target: self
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

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject collection mapper overrides for properties not declared on the prefab", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          cell: {
            state: {
              goal: 0
            },
            components: {
              tint: {
                color: "#fff"
              }
            }
          }
        };

        const ${ROOT} = {
          children: {
            cells: collection(prefabs.cell, {
              from: map(range(1), (_item, index) => ({
                pos: vec3(index, 0, 0),
                health: index
              }))
            })
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      'root.children.cells.pos does not exist on prefab "cell".',
    );
    expect(result.diagnostics[1].messageText).toBe(
      'root.children.cells.health does not exist on prefab "cell".',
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

  it("should accept helper-driven raycast flow in update bodies without animate", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            shoot(self, world) {
              const hits = raycast({
                origin: vec3(0, 0, 0),
                direction: vec3(1, 0, 0)
              });
              const hit = hits[0];
              claimEntity(hit.target, "projectile-impact");
              destroy(hit.target);
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject observable operators outside an observable .pipe(...) chain", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onUpdate: {
            move(self, world) {
              take(1);
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.onUpdate.move.take can only be used inside an observable .pipe(...) chain.",
    );
  });

  it("should accept observable tap callbacks with 1 parameter", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onStart: {
            watch(self, world) {
              interval(100)
                .pipe(
                  take(1),
                  tap((tick) => {
                    log(tick);
                  }),
                )
                .subscribe((_tick) => {});
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should reject invalid observable tap callback arity", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          onStart: {
            watch(self, world) {
              interval(100)
                .pipe(
                  tap((tick, extra) => {
                    log(tick);
                  }),
                )
                .subscribe((_tick) => {});
            }
          }
        };
      `,
      { fileName: "playable.sp" },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.onStart.watch.pipe callbacks must declare exactly 1 parameter.",
    );
  });

  it("should accept subscribe inside fsm.onEnter with observable sources", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              components: {
                raycastable: {}
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                },
                onEnter: {
                  active(self, world) {
                    query(world.runner).subscribe((hits) => {
                      log(hits.length);
                    });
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

  it("should reject subscribe outside fsm.onEnter", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            watch(self, world) {
              raycast({
                origin: vec3(0, 0, 0),
                direction: vec3(1, 0, 0)
              }).subscribe((hits) => {
                log(hits.length);
              });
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
      "root.onUpdate.watch.subscribe can only be used inside fsm.onEnter state lifecycle hooks or onStart setup hooks.",
    );
  });

  it("should accept direct state observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            ready: false
          },
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                self.state.ready.subscribe((ready) => {
                  log(ready);
                });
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
  it("should accept matchesState observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {
                START: "active"
              },
              active: {}
            },
            onEnter: {
              idle(self, world) {
                matchesState(self, "active").subscribe((active) => {
                  log(active);
                });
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

  it("should accept currentState observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {
                START: "active"
              },
              active: {}
            },
            onEnter: {
              idle(self, world) {
                currentState(self).subscribe((state) => {
                  log(state);
                });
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

  it("should accept stateChanges observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {
                START: "active"
              },
              active: {}
            },
            onEnter: {
              idle(self, world) {
                stateChanges(self).subscribe((change) => {
                  log(change.to);
                });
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

  it("should accept frame observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                frame().subscribe((tick) => {
                  log(tick.delta);
                  log(tick.elapsed);
                });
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

  it("should accept tween observe sources with lerp helpers in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {}
        };

        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                const tracer = spawn(prefabs.tracer);
                tween({ duration: 120, ease: "linear" }).subscribe((t) => {
                  moveTo(tracer, lerpVec3(vec3(0, 0, 0), vec3(2, 4, 6), t));
                  log(lerp(0, 10, t));
                });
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

  it("should accept from sources with concatMap tween pipelines", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                const segments = [
                  { start: vec3(0, 0, 0), end: vec3(1, 0, 0), durationMs: 50 },
                  { start: vec3(1, 0, 0), end: vec3(1, 1, 0), durationMs: 50 },
                ];

                from(segments)
                  .pipe(
                    concatMap((segment) =>
                      tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                        map((t) => lerpVec3(segment.start, segment.end, t)),
                      ),
                    ),
                  )
                  .subscribe((position) => {
                    moveTo(position);
                  });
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

  it("should accept shareLatest on reusable movement streams", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                const movement = from([
                  { start: vec3(0, 0, 0), end: vec3(1, 0, 0), durationMs: 50 },
                ]).pipe(
                  concatMap((segment) =>
                    tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                      map((t) => lerpVec3(segment.start, segment.end, t)),
                    ),
                  ),
                  shareLatest(),
                );

                movement.subscribe((position) => {
                  moveTo(position);
                });

                combineLatest(frame(), movement).subscribe((parts) => {
                  moveTo(parts[1]);
                });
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

  it("should accept self.parent state and FSM subscriptions in nested children", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            panel: {
              state: {
                stock: 3
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                }
              },
              children: {
                label: {
                  onStart: {
                    watch(self, world) {
                      self.parent.state.stock.subscribe((stock) => {
                        setText(stock);
                      });
                      currentState(self.parent).subscribe((state) => {
                        log(state);
                      });
                    }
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

  it("should reject self.parent from a root entity with no parent", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onStart: {
            watch(self, world) {
              log(self.parent.state.stock);
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(
      result.diagnostics.some((diagnostic) =>
        String(diagnostic.messageText).includes(
          "cannot access self.parent from a root entity with no parent",
        ),
      ),
    ).toBe(true);
  });

  it("should accept transition helper calls for local FSM events", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            context: {
              nextGoal: 0
            },
            states: {
              idle: {
                START: "active"
              },
              active: {}
            }
          },
          onUpdate: {
            tick(self, world) {
              transition("START", { nextGoal: 2 });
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

  it("should reject undeclared FSM events and payload context fields", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            context: {
              nextGoal: 0
            },
            states: {
              idle: {
                START: "active"
              },
              active: {}
            }
          },
          children: {
            worker: {
              fsm: {
                initial: "idle",
                context: {
                  nextGoal: 0
                },
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                }
              }
            }
          },
          onUpdate: {
            tick(self, world) {
              transition("MISSING");
              sendState(world.worker, "START", { wrongField: 1 });
              sendStateSync(world.worker, "START", { wrongFieldSync: 1 });
              matchesState(world.worker, "missing");
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics.map((diagnostic) => String(diagnostic.messageText))).toEqual(
      expect.arrayContaining([
        `root.onUpdate.tick.transition event references undeclared event "MISSING" on root.`,
        `root.onUpdate.tick.sendState payload for world.worker references undeclared fsm.context field "wrongField" on worker.`,
        `root.onUpdate.tick.sendStateSync payload for world.worker references undeclared fsm.context field "wrongFieldSync" on worker.`,
        `root.onUpdate.tick.matchesState state references undeclared state "missing" on worker.`,
      ]),
    );
  });

  it("should accept query observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    query(world.cells).subscribe((cells) => {
                      log(cells.length);
                    });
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

  it("should accept query predicates over collection runtime objects", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    query(world.cells, (cell) => cell.state.goal === 0).subscribe((cells) => {
                      log(cells.length);
                    });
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

  it("should accept queryChanges observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    queryChanges(world.cells, (cell) => cell.state.goal === 0).subscribe((change) => {
                      log(change.added.length);
                      log(change.removed.length);
                      log(change.current.length);
                    });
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

  it("should accept overlapChanges observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            zone: {},
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    overlapChanges(world.zone).subscribe((change) => {
                      log(change.added.length);
                      log(change.removed.length);
                      log(change.current.length);
                    });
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

  it("should accept timer observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                timer(250).subscribe((elapsed) => {
                  log(elapsed);
                });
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

  it("should accept interval observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                interval(100).subscribe((tick) => {
                  log(tick);
                });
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

  it("should accept pointer and keyboard fromEvent(...) observe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                fromEvent("pointerdown").subscribe((event) => {
                  log(event.pressed);
                });
                fromEvent("pointermove").subscribe((event) => {
                  log(event.moved);
                });
                fromEvent("keydown").subscribe((event) => {
                  if (event.ctrlKey) {
                    log(event.key);
                    log(event.code);
                  }
                });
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

  it("should accept composed subscriptions with combineLatest and debounce operators", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            ready: false
          },
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                combineLatest(
                  self.state.ready.pipe(distinctUntilChanged()),
                  fromEvent("pointermove").pipe(debounceTime(200)),
                  interval(1000)
                )
                  .pipe(
                    filter((value) => value[0]),
                    map((value) => value),
                  )
                  .subscribe((value) => {
                    log(value);
                  });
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

  it("should reject helper-form observable composition once source.pipe(...) is the only composition entry", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            ready: false
          },
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                filter(fromEvent("pointermove"), (value) => value.moved).subscribe((value) => {
                  log(value);
                });
              }
            }
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).not.toHaveLength(0);
  });

  it("should allow hitsPointer as a helper inside fromEvent pointer callbacks", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            button: {
              components: {
                raycastable: {}
              }
            }
          },
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                fromEvent("pointerdown").subscribe((event) => {
                  if (hitsPointer(world.button)) {
                    log(event.type);
                  }
                });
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

  it("should accept subscribe(...) inside onStart setup hooks", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onStart: {
            boot(self, world) {
              fromEvent("keydown").subscribe((event) => {
                log(event.key);
              });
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

  it("should reject non-raycast non-state subscribe sources in the first slice", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                range(3).subscribe((values) => {
                  log(values.length);
                });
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
      "root.fsm.onEnter.idle.subscribe source must currently be a raycast(...) source, a destroyed(...) source, an observable source, direct state access, currentState(...), stateChanges(...), or matchesState(...).",
    );
  });
});
