import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";
import { getDiagnosticSourceText } from "@test/diagnostics";

describe("validation/event", () => {
  it("should reject non-object events sections through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("not assignable");
  });

  it("should reject duplicate event names through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTick: update(() => {}),
            onTick: update(() => {})
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
  });

  it("should reject non-helper event values through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTouch: 123
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("not assignable");
  });

  it("should reject unsupported event helpers through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTick: banana(() => {})
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
  });

  it("should reject invalid event helper arity through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onEnter: enter(() => {})
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
  });

  it("should reject unknown event targets", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onEnter: enter(tree, () => {})
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.events.onEnter.enter must target a known entity binding.",
    );
  });

  it("should reject non-function event callbacks through native types", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTick: update(123)
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("not assignable");
    expect(getDiagnosticSourceText(result.diagnostics[0])).toBe("123");
  });

  it("should validate callbacks through the systems function surface", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTick: update((step) => {
              moveBy(step);
            })
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.events.onTick.update uses unsupported identifier "step".',
    );
  });

  it("should accept helper-based event callbacks", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            tree: {}
          },
          events: {
            onTick: update(() => {
              moveBy(vec3(1, 0, 0));
            }),
            onEnterTree: enter(tree, () => {
              moveTo(vec3(0, 0, 0));
            })
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should resolve children declared after events when validating event targets", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onEnterTree: enter(tree, () => {})
          },
          children: {
            tree: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
  });

  it("should validate callback bodies through the same function-body rules as systems", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          events: {
            onTick: update(() => {
              banana();
            })
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.events.onTick.update uses unsupported helper "banana".',
    );
  });
});
