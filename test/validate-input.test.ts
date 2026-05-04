import { describe, expect, it } from "vitest";

import { validateInput } from "../src/validation/validate-input";

describe("validateInput local scope", () => {
  it("rejects using a local before declaration", () => {
    const result = validateInput({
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
    const result = validateInput({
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

    expect("errors" in result).toBe(false);
  });
});
