import { describe, expect, it } from "vitest";

import { compile } from "../src";

describe("compiler/compile", () => {
  it("compiles normalized arrow-keys-movement through locals and core systems", async () => {
    const result = await compile({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "player",
            name: "player",
            components: [
              {
                type: "pos",
                pos: {
                  x: 0,
                  y: 0,
                },
              },
            ],
            systems: [
              {
                type: "arrow-keys-movement",
                entityId: "player",
                speed: 200,
              },
            ],
          },
        ],
      },
    });

    expect("errors" in result).toBe(false);
    if ("errors" in result) {
      return;
    }

    expect(result.html).toContain("let local_direction");
    expect(result.html).toContain('k.isKeyDown("left")');
    expect(result.html).toContain(".move(");
    expect(result.html).not.toContain("arrow-keys-movement");
  });
});
