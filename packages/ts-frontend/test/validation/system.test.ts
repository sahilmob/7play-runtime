import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/system", () => {
  it("should reject non-object systems section entries", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.systems.move must be an object literal.");
  });

  it("should reject duplicate systems names", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {
              log: {}
            },
            move: {
              log: {}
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
      'root.systems contains duplicate property "move".',
    );
  });

  it("should require exactly one system kind per system", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.systems.move must declare exactly one system kind.",
    );
  });

  it("should reject unsupported system kinds", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {
              banana: {}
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
      'root.systems.move contains unsupported system kind "banana". Allowed system kinds: call, if, let, log, moveBy, moveTo, pauseSound, playSoundOnce, render, repeat, repeatEach, resumeSound, rotateBy, set, setVolume, soundController, toggleSound, whileOverlapping.',
    );
  });

  it("should require system kind object literals", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {
              moveBy: 123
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
      "root.systems.move.moveBy must be an object literal.",
    );
  });

  it("should reject unsupported system options", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {
              moveBy: {
                value: 1
              }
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
      'root.systems.move.moveBy contains unsupported option "value". Allowed options: by.',
    );
    expect(result.diagnostics[1].messageText).toBe('root.systems.move.moveBy must declare "by".');
  });

  it("should require mandatory system options", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            gate: {
              if: {}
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
      'root.systems.gate.if must declare "condition".',
    );
    expect(result.diagnostics[1].messageText).toBe('root.systems.gate.if must declare "then".');
  });

  it("should enforce render target xor options", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            show: {
              render: {
                prefab: "tree",
                entity: "worker"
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
      'root.systems.show.render must declare exactly one of "prefab" or "entity".',
    );
  });
});
