import { validateInput } from "@/index";
import { createInput } from "@test/helpers";
import { describe, expect, it } from "vitest";

describe("core/entity-capabilities", () => {
  it("rejects if entity doesn't expose move()", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            systems: [
              {
                type: "move",
                by: {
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
    expect(result.errors).toEqual([
      {
        instancePath: "/root/children/0/systems/0/entityId",
        message: "must reference an entity that exposes move()",
      },
    ]);
  });
  it("rejects rotate if entity doesn't have angle components", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            systems: [
              {
                type: "rotate",
                by: 90,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/children/0/systems/0/entityId",
        message: "must reference an entity that exposes angle",
      },
    ]);
  });
  it("rejects spin if entity doesn't have angle components", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            systems: [
              {
                type: "spin",
                speed: 10,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/children/0/systems/0/entityId",
        message: "must reference an entity that exposes angle",
      },
    ]);
  });
  it("rejects constant-velocity if entity doesn't have move components", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            systems: [
              {
                type: "constant-velocity",
                velocity: {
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
    expect(result.errors).toEqual([
      {
        instancePath: "/root/children/0/systems/0/entityId",
        message: "must reference an entity that exposes move()",
      },
    ]);
  });
  it("rejects arrow-keys-movement if entity doesn't expose move()", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            systems: [
              {
                type: "arrow-keys-movement",
                speed: 10,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/children/0/systems/0/entityId",
        message: "must reference an entity that exposes move()",
      },
    ]);
  });

  it("accepts move if entity exposes move()", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            components: [
              {
                type: "pos",
                pos: {
                  x: 1,
                  y: 1,
                },
              },
            ],
            systems: [
              {
                type: "move",
                by: {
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
    expect("errors" in result).toBe(false);
  });

  it("accept rotate if entity does have angle components", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            components: [
              {
                type: "rotate",
                angle: 12,
              },
            ],
            systems: [
              {
                type: "rotate",
                by: 90,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accept spin if entity does have angle components", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            components: [
              {
                type: "rotate",
                angle: 12,
              },
            ],
            systems: [
              {
                type: "spin",
                speed: 90,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });

  it("accepts constant-velocity if entity exposes move()", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            components: [
              {
                type: "pos",
                pos: {
                  x: 1,
                  y: 1,
                },
              },
            ],
            systems: [
              {
                type: "constant-velocity",
                velocity: {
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
    expect("errors" in result).toBe(false);
  });

  it("accepts arrow-keys-movement if entity exposes move()", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "test-entity",
            name: "test-entity",
            components: [
              {
                type: "pos",
                pos: {
                  x: 1,
                  y: 1,
                },
              },
            ],
            systems: [
              {
                type: "arrow-keys-movement",
                speed: 10,
              },
            ],
          },
        ],
      },
    });

    const result = validateInput(input);
    expect("errors" in result).toBe(false);
  });
});
