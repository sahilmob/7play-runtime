import { validateInput } from "@/index";
import { createInput } from "@test/helpers";
import { describe, expect, it } from "vitest";

describe("core/call", () => {
  it("rejects if path isn't a method call", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "123245",
            soundId: "sound",
          },
        ],
        events: [
          {
            id: "12345435",
            type: "onUpdate",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "123245",
                  path: [{ type: "call", name: "volume" }],
                },
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "sound",
          name: "sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: 'must reference a valid binding path on sound controller "123245"',
      },
    ]);
  });

  it("rejects if path isn't valid", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "123245",
            soundId: "sound",
          },
        ],
        events: [
          {
            id: "12345435",
            type: "onUpdate",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "123245",
                  path: ["invalid"],
                },
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "sound",
          name: "sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: 'must reference a valid binding path on sound controller "123245"',
      },
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: "must reference a binding path ending in a method call",
      },
    ]);
  });

  it("rejects if path is missing", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "123245",
            soundId: "sound",
          },
        ],
        events: [
          {
            id: "12345435",
            type: "onUpdate",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "123245",
                },
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "sound",
          name: "sound",
          src: "sound",
        },
      ],
    });

    const result = validateInput(input);

    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/events/0/callbacks/0/target/path",
        message: "must reference a callable binding path",
      },
    ]);
  });
});
