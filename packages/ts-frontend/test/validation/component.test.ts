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

  it("should validate component option expression categories", () => {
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

    expect(result.diagnostics).toHaveLength(3);
    expect(result.diagnostics[0].messageText).toBe(
      "root.components.visible.visible must be a boolean expression.",
    );
    expect(result.diagnostics[1].messageText).toBe(
      "root.components.joystick.speed must be a scalar expression.",
    );
    expect(result.diagnostics[2].messageText).toBe(
      "root.components.tint.color must be a string expression.",
    );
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
