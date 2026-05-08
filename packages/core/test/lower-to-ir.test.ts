import { describe, expect, it } from "vitest";

import { lowerToIR } from "@/ir/lower-to-ir";
import { createInput } from "@test/helpers";

describe("lowerToIR", () => {
  it("lowers a representative game tree into IR", () => {
    const input = createInput({
      gameOptions: {
        background: "#000000",
        backgroundAudio: true,
      },
      sprites: [
        {
          id: "hero-sprite",
          name: "hero",
          src: "/hero.png",
        },
      ],
      sounds: [
        {
          id: "theme-sound",
          name: "theme",
          src: "/theme.mp3",
        },
      ],
      bitmapFonts: [
        {
          id: "main-font",
          name: "main",
          src: "/main.png",
          gridW: 8,
          gridH: 8,
        },
      ],
      root: {
        id: "root",
        name: "Root",
        components: [
          {
            type: "pos",
            pos: {
              x: 10,
              y: 20,
            },
          },
          {
            type: "text",
            content: {
              type: "concat",
              parts: [
                "Time: ",
                {
                  type: "fixed",
                  value: 12.345,
                  digits: 2,
                },
              ],
            },
            size: 24,
          },
        ],
        systems: [
          {
            type: "let",
            id: "direction",
            value: {
              type: "vec2",
              x: 0,
              y: 1,
            },
          },
          {
            type: "move",
            by: {
              type: "scale",
              value: {
                type: "call",
                target: {
                  type: "binding-ref",
                  localId: "direction",
                  path: [{ type: "call", name: "unit" }],
                },
                args: [],
              },
              by: 120,
            },
          },
          {
            type: "kaboom",
            position: {
              type: "binding-ref",
              entityId: "root",
              path: ["pos"],
            },
          },
          {
            type: "if",
            condition: {
              type: "is-key-down",
              key: "space",
            },
            then: [
              {
                type: "debug-log",
                args: ["pressed"],
              },
            ],
            else: [
              {
                type: "set-volume",
                value: 0.5,
              },
            ],
          },
        ],
        events: [
          {
            id: "press-space",
            type: "onKeyPress",
            key: "space",
            callbacks: [
              {
                type: "call",
                target: {
                  type: "binding-ref",
                  eventId: "press-space",
                  path: [{ type: "call", name: "cancel" }],
                },
                args: [],
              },
            ],
          },
        ],
        children: [
          {
            id: "child",
            name: "Child",
            components: [
              {
                type: "sprite",
                spriteId: "hero-sprite",
              },
            ],
          },
        ],
      },
    });

    const result = lowerToIR(input);

    expect(result).toMatchObject({
      kind: "Game",
      gameOptions: {
        kind: "GameOptions",
        background: "#000000",
        backgroundAudio: true,
      },
      sprites: [
        {
          kind: "SpriteAsset",
          id: "hero-sprite",
        },
      ],
      sounds: [
        {
          kind: "SoundAsset",
          id: "theme-sound",
        },
      ],
      bitmapFonts: [
        {
          kind: "BitmapFontAsset",
          id: "main-font",
          gridW: 8,
          gridH: 8,
        },
      ],
      root: {
        kind: "Entity",
        id: "root",
        components: [
          {
            kind: "PosComponent",
            pos: {
              kind: "Vec2LiteralExpression",
              x: 10,
              y: 20,
            },
          },
          {
            kind: "TextComponent",
            content: {
              kind: "ConcatExpression",
              parts: [
                {
                  kind: "StringLiteralExpression",
                  value: "Time: ",
                },
                {
                  kind: "FixedStringExpression",
                  digits: 2,
                },
              ],
            },
          },
        ],
        systems: [
          {
            kind: "LetStatement",
            id: "direction",
          },
          {
            kind: "MoveStatement",
          },
          {
            kind: "KaboomStatement",
            position: {
              kind: "EntityBindingRef",
              entityId: "root",
            },
          },
          {
            kind: "IfStatement",
            condition: {
              kind: "IsKeyDownExpression",
              key: "space",
            },
            then: [
              {
                kind: "DebugLogStatement",
              },
            ],
            else: [
              {
                kind: "SetVolumeStatement",
              },
            ],
          },
        ],
        events: [
          {
            kind: "OnKeyPressEvent",
            id: "press-space",
            key: "space",
            callbacks: [
              {
                kind: "CallStatement",
                target: {
                  kind: "EventBindingRef",
                  eventId: "press-space",
                },
              },
            ],
          },
        ],
        children: [
          {
            kind: "Entity",
            id: "child",
            components: [
              {
                kind: "SpriteComponent",
                spriteId: "hero-sprite",
              },
            ],
          },
        ],
      },
    });
  });

  it("throws on unsupported input keys", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "Root",
        events: [
          {
            id: "custom",
            type: "onKeyPress",
            key: "custom-key",
            callbacks: [],
          },
        ],
      },
    });

    expect(() => lowerToIR(input)).toThrow("Unsupported input key: custom-key");
  });
});
