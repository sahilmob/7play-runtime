import { describe, expect, it } from "vitest";

import type { Program } from "@7play/language";
import { compile } from "@/index";

describe("compiler/program", () => {
  it("bundles html from language Program ASTs", async () => {
    const program = {
      $type: "Program",
      root: {
        $type: "Entity",
        name: "root",
        children: [],
        components: [],
        systems: [],
        events: [
          {
            $type: "KeyPressEvent",
            name: "press",
            key: "space",
            callbacks: [
              {
                $type: "DebugLogSystem",
                args: ["pressed"],
              },
            ],
          },
          {
            $type: "UpdateEvent",
            name: "tick",
            callbacks: [
              {
                $type: "DebugLogSystem",
                args: ["tick"],
              },
            ],
          },
        ],
      },
      sprites: {
        $type: "Sprites",
        items: [
          {
            $type: "Sprite",
            name: "hero",
            src: "hero.png",
          },
        ],
      },
      config: {
        $type: "Config",
        background: "blue",
      },
    } as unknown as Program;

    const result = await compile(program);

    expect(result.html).toContain("kaplay");
    expect(result.html).toContain('root.loadSprite("hero", "hero.png")');
    expect(result.html).toContain('const press = root.onKeyPress("space"');
    expect(result.html).toContain("const tick = root.onUpdate(() =>");
    expect(result.html).toContain('root.debug.log("pressed")');
  });

  it("bundles sound controllers and explicit calls from Program ASTs", async () => {
    const program = {
      $type: "Program",
      root: {
        $type: "Entity",
        name: "root",
        children: [],
        components: [],
        events: [],
        systems: [
          {
            $type: "SoundControllerSystem",
            name: "bgm",
            sound: {
              $refText: "theme",
            },
            options: [
              {
                $type: "LoopSoundOption",
              },
              {
                $type: "VolumeSoundOption",
                volume: {
                  $type: "NumberLiteralExpr",
                  value: 0.5,
                },
              },
            ],
          },
          {
            $type: "CallSystem",
            target: {
              $type: "SoundControllerCallTarget",
              controller: {
                $refText: "bgm",
              },
              method: {
                $refText: "seek",
              },
            },
            args: [
              {
                $type: "DivScalarExpr",
                left: {
                  $type: "NumberLiteralExpr",
                  value: 9,
                },
                right: {
                  $type: "NumberLiteralExpr",
                  value: 3,
                },
              },
            ],
          },
        ],
      },
      sounds: {
        $type: "Sounds",
        items: [
          {
            $type: "Sound",
            name: "theme",
            src: "theme.mp3",
          },
        ],
      },
    } as unknown as Program;

    const result = await compile(program);

    expect(result.html).toContain('root.loadSound("theme", "theme.mp3")');
    expect(result.html).toContain(
      'const soundController_bgm = root.play("theme", { loop: true, volume: 0.5 })',
    );
    expect(result.html).toContain("soundController_bgm.seek(9 / 3)");
  });

  it("bundles high-level alias systems from Program ASTs", async () => {
    const program = {
      $type: "Program",
      root: {
        $type: "Entity",
        name: "root",
        children: [
          {
            $type: "Entity",
            name: "player",
            components: [],
            events: [],
            systems: [
              {
                $type: "ArrowKeysMovementSystem",
                speed: {
                  $type: "NumberLiteralExpr",
                  value: 200,
                },
              },
            ],
            children: [],
          },
          {
            $type: "Entity",
            name: "spinner",
            components: [],
            events: [],
            systems: [
              {
                $type: "SpinSystem",
                speed: {
                  $type: "NumberLiteralExpr",
                  value: 90,
                },
              },
              {
                $type: "ConstantVelocitySystem",
                velocity: {
                  $type: "Vec2LiteralExpr",
                  x: {
                    $type: "NumberLiteralExpr",
                    value: 3,
                  },
                  y: {
                    $type: "NumberLiteralExpr",
                    value: 4,
                  },
                },
              },
            ],
            children: [],
          },
        ],
        components: [],
        systems: [],
        events: [],
      },
    } as unknown as Program;

    const result = await compile(program);

    expect(result.html).toContain("const player = root.add([])");
    expect(result.html).toContain("player.onUpdate(() =>");
    expect(result.html).toContain('root.isKeyDown("left")');
    expect(result.html).toContain("player.move(local_direction.unit().scale(200))");
    expect(result.html).toContain("spinner.onUpdate(() =>");
    expect(result.html).toContain("spinner.angle += (90 * root.dt())");
    expect(result.html).toContain("spinner.move(root.vec2(3, 4))");
  });

  it("bundles locals, if blocks, and text expressions from Program ASTs", async () => {
    const program = {
      $type: "Program",
      root: {
        $type: "Entity",
        name: "root",
        components: [],
        events: [],
        systems: [
          {
            $type: "LetSystem",
            name: "count",
            value: {
              $type: "NumberLiteralExpr",
              value: 10,
            },
          },
          {
            $type: "IfSystem",
            condition: {
              $type: "GtScalarExpr",
              left: {
                $type: "LocalScalarRefExpr",
                local: "count",
              },
              right: {
                $type: "NumberLiteralExpr",
                value: 5,
              },
            },
            thenBranch: [
              {
                $type: "SetSystem",
                target: {
                  $type: "LocalAssignmentTarget",
                  local: {
                    $type: "LocalScalarRefExpr",
                    local: "count",
                  },
                },
                value: {
                  $type: "AddScalarExpr",
                  left: {
                    $type: "LocalScalarRefExpr",
                    local: "count",
                  },
                  right: {
                    $type: "NumberLiteralExpr",
                    value: 1,
                  },
                },
              },
            ],
            elseBranch: [
              {
                $type: "SetVolumeSystem",
                value: {
                  $type: "NumberLiteralExpr",
                  value: 0.5,
                },
              },
            ],
          },
        ],
        children: [
          {
            $type: "Entity",
            name: "label",
            components: [
              {
                $type: "TextComponent",
                content: {
                  $type: "ConcatStringExpr",
                  parts: [
                    {
                      $type: "StringLiteralExpr",
                      value: "Count: ",
                    },
                    {
                      $type: "FixedStringExpr",
                      value: {
                        $type: "GenericRefExpr",
                        target: {
                          $refText: "width",
                        },
                        access: [],
                      },
                      digits: 0,
                    },
                  ],
                },
              },
            ],
            events: [],
            systems: [],
            children: [],
          },
        ],
      },
    } as unknown as Program;

    const result = await compile(program);

    expect(result.html).toContain("let local_count = 10");
    expect(result.html).toContain("if (local_count > 5)");
    expect(result.html).toContain("local_count = local_count + 1");
    expect(result.html).toContain("root.setVolume(0.5)");
    expect(result.html).toContain(
      'const label = root.add([root.text("Count: " + (root.width()).toFixed(0))])',
    );
  });

  it("injects bundled output into a custom html template", async () => {
    const program = {
      $type: "Program",
      root: {
        $type: "Entity",
        name: "root",
        children: [],
        components: [],
        systems: [],
        events: [],
      },
    } as unknown as Program;

    const result = await compile(program, {
      htmlTemplate: "<html><body><main id='app'></main></body></html>",
    });

    expect(result.html).toContain("<main id='app'></main>");
    expect(result.html).toContain('<script type="module">');
    expect(result.html).toContain('const root = kaplay({"global":false});');
    expect(result.html).toContain("</script></body></html>");
  });
});
