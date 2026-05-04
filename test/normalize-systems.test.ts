import { describe, expect, it } from "vitest";

import { normalizeRootEntity } from "../src/compiler/normalize-systems";

describe("normalizeRootEntity", () => {
  it("normalizes arrow-keys-movement into a generated onUpdate event", () => {
    const root = normalizeRootEntity({
      id: "root",
      name: "root",
      children: [
        {
          id: "player",
          name: "player",
          systems: [
            {
              type: "arrow-keys-movement",
              entityId: "player",
              speed: 200,
            },
          ],
        },
      ],
    });

    const player = root.children?.[0] as
      | {
          systems?: unknown[];
          events?: Array<{ type: string; callbacks: unknown[] }>;
        }
      | undefined;

    expect(player?.systems ?? []).toEqual([]);
    expect(player?.events).toHaveLength(1);
    expect(player?.events?.[0]?.type).toBe("onUpdate");
    expect(player?.events?.[0]?.callbacks[0]).toMatchObject({
      type: "let",
      id: "direction",
    });
  });

  it("normalizes sound controller aliases into core set systems", () => {
    const root = normalizeRootEntity({
      id: "root",
      name: "root",
      systems: [
        {
          type: "toggle-sound",
          controller: {
            type: "binding-ref",
            soundControllerId: "music",
          },
        },
      ],
    });

    expect(root.systems).toEqual([
      {
        type: "set",
        target: {
          type: "binding-ref",
          soundControllerId: "music",
          path: ["paused"],
        },
        value: {
          type: "not",
          value: {
            type: "binding-ref",
            soundControllerId: "music",
            path: ["paused"],
          },
        },
      },
    ]);
  });
});
