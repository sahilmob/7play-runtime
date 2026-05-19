import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/system", () => {
  it("should reject non-object systems sections", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.systems must be an object literal.");
  });

  it("should reject duplicate systems names", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.systems contains duplicate property "move".',
    );
  });

  it("should reject non-function system values", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.systems.move must be a function.");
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

  it("should reject system parameters", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.systems.move cannot declare parameters.");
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

  it("should validate inline vector helper shape for moveTo", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move() {
              moveTo(log());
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
      "root.systems.move.moveTo inline vectors must use vec3(...) or vec2(...).",
    );
  });

  it("should validate inline vec3 arity for moveBy", () => {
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
      "root.systems.move.moveBy vec3(...) must receive exactly 3 arguments.",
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
});
