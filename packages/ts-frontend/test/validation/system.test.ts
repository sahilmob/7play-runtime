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
});
