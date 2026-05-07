import { validateInput } from "@/index";
import { createInput } from "@test/helpers";
import { describe, expect, it } from "vitest";

describe("core/set", () => {
  it("rejects set on type mismatch string -> number", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: "hello",
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: 123,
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
  it("rejects set on type mismatch number -> string", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: 123,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: "hello",
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/value",
        message: "must be a valid number expression",
      },
    ]);
  });
  it("rejects set on type mismatch boolean -> string", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: true,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: "hello",
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/value",
        message: "must be a valid boolean expression",
      },
    ]);
  });
  it("rejects set on type mismatch vec2 -> string", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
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
              localId: "12345",
            },
            value: "hello",
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/1/value",
        message: "must be a valid vec2 expression",
      },
    ]);
  });

  it("accept set on type match -> string", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: "hello",
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: "world",
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });
  it("accept set on type match -> number", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: 123,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: 456,
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accept set on type match -> boolean", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: true,
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: false,
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accept set on type match -> vec2", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: {
              type: "vec2",
              x: 10,
              y: 20,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
            },
            value: {
              type: "vec2",
              x: 455,
              y: 6764,
            },
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accept set on type match -> vec2.x", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: {
              type: "vec2",
              x: 10,
              y: 20,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
              path: ["x"],
            },
            value: 7866,
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });
  it("accept set on type match -> vec2.y", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "12345",
            value: {
              type: "vec2",
              x: 10,
              y: 20,
            },
          },
          {
            type: "set",
            target: {
              type: "binding-ref",
              localId: "12345",
              path: ["y"],
            },
            value: 7876,
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });
});
