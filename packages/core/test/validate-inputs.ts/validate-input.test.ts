import { describe, expect, it } from "vitest";

import { createInput } from "@test/helpers";
import { validateInput } from "@/validation/validate-input";

describe("validateInput local scope", () => {
  it("rejects using a local before declaration", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "direction",
              path: ["x"],
            },
            value: 1,
          },
        ],
      },
    });
    const result = validateInput(input);

    expect("errors" in result).toBe(true);
    if ("errors" in result) {
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            instancePath: "/root/systems/0/target/localId",
            message: 'must reference an existing local id "direction"',
          }),
        ]),
      );
    }
  });

  it("accepts a declared local used later in the same block", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "direction",
            value: {
              type: "vec2",
              x: 0,
              y: 0,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "direction",
              path: ["x"],
            },
            value: -1,
          },
        ],
      },
    });
    const result = validateInput(input);

    expect("errors" in result).toBe(false);
  });

  it("accepts a declared local used later in the nested block", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "direction",
            value: {
              type: "vec2",
              x: 0,
              y: 0,
            },
          },
          {
            type: "if",
            condition: true,
            then: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  localId: "direction",
                  path: ["x"],
                },
                value: 0,
              },
            ],
          },
        ],
      },
    });
    const result = validateInput(input);

    expect("errors" in result).toBe(false);
  });

  it("rejects using a local declared in a nested block outside that block", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "if",
            condition: true,
            then: [
              {
                type: "let",
                id: "direction",
                value: {
                  type: "vec2",
                  x: 0,
                  y: 0,
                },
              },
            ],
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "direction",
              path: ["x"],
            },
            value: -1,
          },
        ],
      },
    });
    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/target/localId",
        message: 'must reference an existing local id "direction"',
      },
    ]);
  });

  it("accept writes local usages", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "aString",
            value: "hello",
          },
          {
            type: "let",
            id: "aBool",
            value: true,
          },
          {
            type: "let",
            id: "aVec2",
            value: {
              type: "vec2",
              x: 2,
              y: 2,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "aString",
            },
            value: "world",
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "aBool",
            },
            value: false,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "aVec2",
            },
            value: {
              x: 100,
              y: 100,
            },
          },
        ],
      },
    });
    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("rejects writing into invalid paths", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "aVec2",
            value: {
              type: "vec2",
              x: 2,
              y: 2,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "aVec2",
              path: ["z"],
            },
            value: -1,
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");

    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/target/path",
        message: 'must reference a valid writable binding path on local "aVec2"',
      },
    ]);
  });

  it("reject set if value type is mismatched", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "aString",
            value: "hello",
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "aString",
            },
            value: false,
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");

    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/value",
        message: "must be a valid string expression",
      },
    ]);
  });

  it("accept call target when value is valid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",

        systems: [
          {
            type: "sound-controller",
            soundId: "bell",
            id: "sound-controller",
          },
          {
            type: "call",
            target: {
              type: "binding-ref",
              soundControllerId: "sound-controller",
              path: [{ type: "call", name: "time" }],
            },
          },
        ],
      },
      sounds: [
        {
          id: "bell",
          name: "bell",
          src: "/src/assets/sound/mark_voice.wav",
        },
      ],
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("rejects call target when invalid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "call",
            target: {
              type: "binding-ref",
              soundControllerId: "12345",
              path: [{ type: "call", name: "time" }],
            },
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");

    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/target/soundControllerId",
        message: 'must reference an existing sound controller id "12345"',
      },
    ]);
  });

  it("rejects if a scope variable is cross reference between 'if' and 'else'", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "if",
            condition: true,
            then: [
              {
                type: "let",
                id: "someVar",
                value: "xyx",
              },
            ],
            else: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  localId: "someVar",
                },
                value: "abc",
              },
            ],
          },
        ],
      },
    });
    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");

    expect("errors" in result).toBe(true);
  });

  it("rejects if entity id is invalid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "12344",
            name: "test",
            components: [
              {
                type: "rotate",
                angle: 0,
              },
            ],
          },
        ],
        systems: [
          {
            type: "spin",
            entityId: "45654",
            speed: 90,
          },
        ],
      },
    });
    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/entityId",
        message: 'must reference an existing entity id "45654"',
      },
    ]);
  });

  it("rejects if event id is invalid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        events: [
          {
            type: "onKeyPress",
            id: "123435345",
            key: "space",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  eventId: "333333345",
                  path: [{ type: "call", name: "cancel" }],
                },
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result["errors"]!).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/eventId",
        message: 'must reference an existing event id "333333345"',
      },
    ]);
  });

  it("rejects if shouldControllerId is invalid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        events: [
          {
            type: "onKeyPress",
            key: "space",
            id: "45345346",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "123433",
                  path: [{ type: "call", name: "time" }],
                },
              },
            ],
          },
        ],
      },
    });
    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/soundControllerId",
        message: 'must reference an existing sound controller id "123433"',
      },
    ]);
  });

  it("rejects on type mismatch on valid paths", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "12334",
            name: "test",
            components: [
              {
                type: "pos",
                pos: {
                  x: 10,
                  y: 20,
                },
              },
            ],
          },
        ],
        events: [
          {
            type: "onUpdate",
            id: "7688767564",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  entityId: "12334",
                  path: ["pos", "x"],
                },
                value: "hello",
              },
            ],
          },
        ],
      },
    });
    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");

    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/value",
        message: "must be a valid number expression",
      },
    ]);
  });

  it("rejects if the binding path is invalid on entities", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "12334",
            name: "test",
            components: [
              {
                type: "pos",
                pos: {
                  x: 10,
                  y: 20,
                },
              },
            ],
          },
        ],
        events: [
          {
            type: "onUpdate",
            id: "7688767564",
            callbacks: [
              {
                type: "set",
                target: {
                  type: "binding-ref",
                  entityId: "12334",
                  path: ["pos", "z"],
                },
                value: 12,
              },
            ],
          },
        ],
      },
    });
    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: 'must reference a valid writable binding path on entity "12334"',
      },
    ]);
  });

  it("rejects if binding path is invalid on events", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        events: [
          { type: "onKeyPress", id: "333333345", key: "space", callbacks: [] },
          {
            type: "onKeyPress",
            id: "123435345",
            key: "space",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  eventId: "333333345",
                  path: [{ type: "call", name: "remove" }],
                },
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result["errors"]!).toEqual([
      {
        instancePath: "/root/events/1/callbacks/0/target/path",
        message: 'must reference a valid binding path on event "333333345"',
      },
    ]);
  });

  it("rejects if binding path is invalid on sound controller", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        events: [
          {
            type: "onKeyPress",
            key: "space",
            id: "45345346",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "123433",
                  path: [{ type: "call", name: "elapsed" }],
                },
              },
            ],
          },
        ],
        systems: [
          {
            type: "sound-controller",
            id: "123433",
            soundId: "43564456",
          },
        ],
      },
      sounds: [
        {
          id: "43564456",
          name: "sound",
          src: "test",
        },
      ],
    });
    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: 'must reference a valid binding path on sound controller "123433"',
      },
    ]);
  });
});
