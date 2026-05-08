import { validateInput } from "@/index";
import { createInput } from "@test/helpers";
import { describe, expect, it } from "vitest";

describe("core/expressions", () => {
  it("rejects boolean expressions where numbers are required", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "draw-rect",
            pos: {
              x: 0,
              y: 0,
            },
            width: true,
            height: 16,
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual(
      expect.arrayContaining([
        {
          instancePath: "/root/systems/0/width",
          message: "must be a valid number expression",
        },
      ]),
    );
  });

  it("rejects string expressions where vec2 expressions are required", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "draw-rect",
            pos: "hello",
            width: 100,
            height: 16,
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual(
      expect.arrayContaining([
        {
          instancePath: "/root/systems/0/pos",
          message: "must be a valid vec2 expression",
        },
      ]),
    );
  });

  it("rejects vec2 expressions where string expressions are required", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "text-entity",
            name: "text-entity",
            components: [
              {
                type: "text",
                content: {
                  x: 10,
                  y: 20,
                },
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual(
      expect.arrayContaining([
        {
          instancePath: "/root/children/0/components/0/content",
          message: "must be a valid string expression",
        },
      ]),
    );
  });

  it("rejects number expressions where boolean expressions are required", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "if",
            condition: 123,
            then: [],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual(
      expect.arrayContaining([
        {
          instancePath: "/root/systems/0/condition",
          message: "must be a valid boolean expression",
        },
      ]),
    );
  });

  it("rejects value-call results used in the wrong type context", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "music",
            soundId: "music-sound",
          },
          {
            type: "if",
            condition: {
              type: "call",
              target: {
                type: "binding-ref",
                soundControllerId: "music",
                path: [{ type: "call", name: "time" }],
              },
              args: [],
            },
            then: [],
          },
        ],
      },
      sounds: [
        {
          id: "music-sound",
          name: "music-sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/condition/target/path",
        message:
          'must reference a valid binding path on sound controller "music" that resolves to a boolean value',
      },
    ]);
  });

  it("accepts boolean comparison expressions with value calls", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "music",
            soundId: "music-sound",
          },
          {
            type: "if",
            condition: {
              type: "gt",
              left: {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: [{ type: "call", name: "duration" }],
                },
                args: [],
              },
              right: 0,
            },
            then: [],
          },
        ],
      },
      sounds: [
        {
          id: "music-sound",
          name: "music-sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accepts nontrivial string expressions in text content", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "music",
            soundId: "music-sound",
          },
        ],
        children: [
          {
            id: "text-entity",
            name: "text-entity",
            components: [
              {
                type: "text",
                content: {
                  type: "concat",
                  parts: [
                    "Time: ",
                    {
                      type: "fixed",
                      value: {
                        type: "call",
                        target: {
                          type: "binding-ref",
                          soundControllerId: "music",
                          path: [{ type: "call", name: "time" }],
                        },
                        args: [],
                      },
                      digits: 2,
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "music-sound",
          name: "music-sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accepts nontrivial vec2 expressions", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "draw-rect",
            pos: {
              type: "center",
            },
            width: 100,
            height: 16,
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });
});
