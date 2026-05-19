import { describe, expect, it } from "vitest";
import { compileSevenPlayTs } from "@7play/ts-frontend";
import { ROOT } from "@/lib/constants";

describe("validation/component", () => {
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

  it("should reject unsupported component kinds", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.components contains unsupported component "banana". Allowed components: animate, draggable, joystick, droppable, model, tint, pos, rotate, scale, visible.',
    );
  });

  it("should require component object literals", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      "root.components.model must be an object literal.",
    );
  });

  it("should reject unsupported component options", () => {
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

    expect(result.diagnostics).toHaveLength(2);
    expect(result.diagnostics[0].messageText).toBe(
      'root.components.tint contains unsupported option "value". Allowed options: color.',
    );
    expect(result.diagnostics[1].messageText).toBe('root.components.tint must declare "color".');
  });

  it("should require mandatory component options", () => {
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
    expect(result.diagnostics[0].messageText).toBe(
      'root.components.joystick must declare "speed".',
    );
  });
});
