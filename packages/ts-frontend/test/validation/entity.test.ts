import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/enitity", () => {
  it("should reject unsupported entity keys", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          test: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root contains unsupported key "test". Allowed entity keys: events, systems, components, state, children.',
    );
  });

  it("should reject non-object state", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: 123
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe("root.state must be an object literal.");
  });

  it("should reject non-primitive state values", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            score: otherValue
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.state.score must be a string, number, or boolean literal.",
    );
  });

  it("should reject non-object child entities", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: 123
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.worker must be an entity object literal.",
    );
  });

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

  it("should reject non-plain object properties in components", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            tile() {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.components must use plain object properties only.",
    );
  });

  it("should reject duplicate state names", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            score: 1,
            score: 2
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      'root.state contains duplicate property "score".',
    );
  });

  it("should reject duplicate systems names", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          systems: {
            move: {},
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
      'root.systems contains duplicate property "move".',
    );
  });

  it("should reject reserved root child names", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            root: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "'root' is reserved for the implicit program root entity and cannot be used as a child name.",
    );
  });

  it("should validate child entity keys recursively", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          children: {
            worker: {
              test: 123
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
      'root.children.worker contains unsupported key "test". Allowed entity keys: events, systems, components, state, children.',
    );
  });
});
