import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/event", () => {
  it("should reject non-object events sections", () => {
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
    expect(result.diagnostics[0].messageText).toBe("root.events must be an object literal.");
  });

  it("should reject duplicate event names", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.events contains duplicate property "onTick".',
    );
  });

  it("should reject non-helper event values", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      "root.events.onTouch must be an event helper call.",
    );
  });

  it("should reject unsupported event helpers", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.events.onTick uses unsupported event helper "banana". Allowed event helpers: touchStart, dragStart, dragMove, dragEnd, enter, exit, update.',
    );
  });

  it("should validate helper arity", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      "root.events.onEnter.enter must receive exactly 2 arguments.",
    );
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

  it("should require callback functions as the last helper argument", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      "root.events.onTick.update must receive a function callback as its last argument.",
    );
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
      "root.events.onTick.update cannot declare parameters.",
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
