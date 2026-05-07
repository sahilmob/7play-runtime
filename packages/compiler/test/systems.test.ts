import { describe, expect, test, beforeEach } from "vitest";

import { buildSystem } from "@/systems";
import { buildBindings } from ".";
import { registerEntityBindings } from "@/entities";
import { buildSounds, registerSoundControllerBindings } from "@/assets";

describe("compiler/systems", () => {
  let bindings = buildBindings();
  beforeEach(() => {
    bindings = buildBindings();
  });

  test("should compile debug-log system", () => {
    const result = buildSystem(
      {
        type: "debug-log",
        args: ["Hello world"],
      },
      bindings,
      "",
      new Map(),
    );

    expect(result).toBe(`k.debug.log("Hello world")`);
  });

  test("should compile kaboom system", () => {
    bindings = new Map(bindings);

    registerEntityBindings(
      {
        id: "root",
        name: "k",
        children: [
          {
            id: "12344",
            name: "aaa",
          },
        ],
      },
      bindings,
    );

    const result = buildSystem(
      {
        type: "kaboom",
        args: [
          {
            type: "binding-ref",
            entityId: "12344",
            path: ["pos"],
          },
        ],
      },
      bindings,
      "",
      new Map(),
    );

    expect(result).toBe(`k.addKaboom(aaa__12344.pos)`);
  });

  test("if should accept nested recursive systems", () => {
    registerSoundControllerBindings(
      {
        id: "root",
        name: "k",
        systems: [
          {
            type: "sound-controller",
            id: "music",
            soundId: "music-sound",
          },
        ],
      },
      bindings,
    );

    buildSounds(
      [
        {
          id: "music-asset",
          name: "music-asset",
          src: "./../",
        },
      ],
      bindings,
    );

    buildSystem(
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
        then: [
          {
            type: "draw-rect",
            pos: {
              type: "vec2",
              x: 0,
              y: {
                type: "sub",
                left: { type: "height" },
                right: 16,
              },
            },
            width: {
              type: "mul",
              left: {
                type: "div",
                left: {
                  type: "call",
                  target: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: [{ type: "call", name: "time" }],
                  },
                  args: [],
                },
                right: {
                  type: "call",
                  target: {
                    type: "binding-ref",
                    soundControllerId: "music",
                    path: [{ type: "call", name: "duration" }],
                  },
                  args: [],
                },
              },
              right: { type: "width" },
            },
            height: 16,
          },
        ],
      },
      bindings,
      "",
      new Map(),
    );
  });
});
