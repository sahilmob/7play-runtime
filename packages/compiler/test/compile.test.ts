import { describe, expect, it } from "vitest";

import { compile } from "../src";

const expectCompileSuccess = async (source: unknown) => {
  const result = await compile(source);

  expect("errors" in result).toBe(false);
  if ("errors" in result) {
    throw new Error(JSON.stringify(result.errors, null, 2));
  }

  return result;
};

describe("compiler/compile", () => {
  it("compiles normalized arrow-keys-movement through locals and core systems", async () => {
    const result = await expectCompileSuccess({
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

    expect(result.html).toContain("let local_direction");
    expect(result.html).toContain('k.isKeyDown("left")');
    expect(result.html).toContain(".move(");
    expect(result.html).not.toContain("arrow-keys-movement");
  });

  it("compiles sound-controller flows with calls and alias normalization", async () => {
    const result = await expectCompileSuccess({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "music",
            soundId: "music-sound",
            paused: true,
            loop: true,
          },
        ],
        events: [
          {
            id: "music-controls",
            type: "onKeyPress",
            key: "space",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  soundControllerId: "music",
                  path: [{ type: "call", name: "seek" }],
                },
                args: [4.24],
              },
              {
                type: "toggle-sound",
                controller: {
                  type: "binding-ref",
                  soundControllerId: "music",
                },
              },
            ],
          },
        ],
      },
      sounds: [
        {
          id: "music-sound",
          name: "music-track",
          src: "/sounds/music.mp3",
        },
      ],
    });

    expect(result.html).toContain('k.loadSound("music-track", "/sounds/music.mp3")');
    expect(result.html).toContain('const soundController_music = k.play("music-track"');
    expect(result.html).toContain("soundController_music.seek(4.24)");
    expect(result.html).toContain("soundController_music.paused = (!soundController_music.paused)");
  });

  it("compiles locals and nested if blocks", async () => {
    const result = await expectCompileSuccess({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "let",
            id: "enabled",
            value: true,
          },
          {
            type: "if",
            condition: {
              type: "binding-ref",
              localId: "enabled",
            },
            then: [
              {
                type: "debug-log",
                args: ["enabled"],
              },
            ],
            else: [
              {
                type: "debug-log",
                args: ["disabled"],
              },
            ],
          },
        ],
      },
    });

    expect(result.html).toContain("let local_enabled = true");
    expect(result.html).toContain("if (local_enabled)");
    expect(result.html).toContain('k.debug.log("enabled")');
    expect(result.html).toContain('k.debug.log("disabled")');
  });

  it("compiles nontrivial text expressions", async () => {
    const result = await expectCompileSuccess({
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
            id: "label",
            name: "label",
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
          name: "music-track",
          src: "/sounds/music.mp3",
        },
      ],
    });

    expect(result.html).toContain('"Time: " + soundController_music.time().toFixed(2)');
    expect(result.html).toContain("k.text(");
  });

  it("compiles normalized spin into onUpdate rotate behavior", async () => {
    const result = await expectCompileSuccess({
      root: {
        id: "root",
        name: "root",
        children: [
          {
            id: "spinner",
            name: "spinner",
            components: [
              {
                type: "rotate",
                angle: 0,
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

    expect(result.html).toContain(".onUpdate(() =>");
    expect(result.html).toContain(".angle = ");
    expect(result.html).toContain("k.dt()");
  });
});
