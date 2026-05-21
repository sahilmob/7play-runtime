import { describe, expect, it } from "vitest";

import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";
import { getDiagnosticSourceText } from "@test/diagnostics";

describe("validation/component", () => {
  it("should reject structural component declaration shape errors", () => {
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
    expect(String(result.diagnostics[0].messageText)).toContain("'tile' does not exist");
  });

  it("should reject unsupported component kinds at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            banana: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain("'banana' does not exist");
  });

  it("should reject non-object component payloads at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            model: 123
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Type 'number' is not assignable to type '{ model: string; }'.",
    );
  });

  it("should reject unsupported component options at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            tint: {
              value: "#fff"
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
      "'value' does not exist in type '{ color: string; }'.",
    );
    expect(getDiagnosticSourceText(result.diagnostics[0])).toContain('value: "#fff"');
  });

  it("should reject missing mandatory component options at declaration time", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          components: {
            joystick: {}
          }
        };
      `,
      {
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(String(result.diagnostics[0].messageText)).toContain(
      "Property 'speed' is missing in type '{}'",
    );
  });

  it("should skip declaration-time component category validation for dynamic expressions", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            visible: true,
            speed: 1,
            color: "red"
          },
          components: {
            visible: {
              visible: state.speed
            },
            joystick: {
              speed: state.color
            },
            tint: {
              color: state.visible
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

  it("should allow component options that match inferred state categories", () => {
    const result = compileSevenPlayTs(
      `
        const ${ROOT} = {
          state: {
            dragging: false,
            speed: 1,
            color: "red"
          },
          components: {
            draggable: {
              dragging: state.dragging
            },
            joystick: {
              speed: state.speed
            },
            tint: {
              color: state.color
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
});
