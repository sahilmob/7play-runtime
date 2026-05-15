import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import {
  checkProgramDocument,
  createLanguageTestServices,
  formatDiagnostics,
} from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  ({ parse } = await createLanguageTestServices({ validation: true }));
});

describe("Validating", () => {
  test("check no errors", async () => {
    document = await parse(`
      entity {
        events [childA keyPress space {
          log "pressed";
        };];
      };
      sprites [hero "hero.png"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toHaveLength(0);
  });

  test("reject duplicate sprite names", async () => {
    document = await parse(`
      entity {
      };
      sprites [hero "hero.png", hero "hero-2.png"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sprite name: hero
      `),
    );
  });

  test("accept boolean visible component values", async () => {
    document = await parse(`
      entity {
        state [
          boolean collected false;
        ];
        components [
          visible !state.collected;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("warn on duplicate sprite src", async () => {
    document = await parse(`
      entity {
      };
      sprites [hero "hero.png", enemy "hero.png"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sprite src: hero.png
      `),
    );
  });

  test("reject duplicate sound names", async () => {
    document = await parse(`
      entity {
      };
      sounds [theme "theme.mp3", theme "theme-alt.mp3"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sound name: theme
      `),
    );
  });

  test("warn on duplicate sound src", async () => {
    document = await parse(`
      entity {
      };
      sounds [theme "theme.mp3", ambient "theme.mp3"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sound src: theme.mp3
      `),
    );
  });

  test("reject duplicate child names", async () => {
    document = await parse(`
      entity {
        children [
          {
            name player;
          };
          {
            name player;
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate child name: player
      `),
    );
  });

  test("reject child entity named root", async () => {
    document = await parse(`
      entity {
        children [
          {
            name root;
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        'root' is reserved for the implicit program root entity.
      `),
    );
  });

  test("reject duplicate event names", async () => {
    document = await parse(`
      entity {
        events [
          jump keyPress space {
            log "a";
          };
          jump keyPress enter {
            log "b";
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate event name: jump
      `),
    );
  });

  test("reject duplicate state names and locals inside state declarations", async () => {
    document = await parse(`
      entity {
        state [
          scalar score 0;
          boolean score false;
          scalar bonus local count;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate state name: score
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Locals are not available in state declarations: count
      `),
    );
  });

  test("reject duplicate sound controller names within an entity", async () => {
    document = await parse(`
      entity {
        systems [
          bgm soundController theme;
          bgm soundController ambient;
        ];
      };
      sounds [
        theme "theme.mp3",
        ambient "ambient.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sound controller name: bgm
      `),
    );
  });

  test("accept drag-drop helpers as area-backed overlap targets", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            draggable;
            sprite bean;
          ];
        };{
          name slot;
          components [
            goalZone;
            rect 20 20;
          ];
        };];
        systems [
          if overlaps(token, slot) {
            log "hit";
          };
        ];
      };
      sprites [bean "bean.png"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject touch and drag events on 2d entities without area or draggable", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            sprite bean;
          ];
          events [
            pick dragStart {
              log "pick";
            };
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'token' requires an area component for touch/drag events.
      `),
    );
  });

  test("reject unnamed 2d helper-backed entities", async () => {
    document = await parse(`
      entity {
        components [
          draggable;
          goalZone;
          rect 20 20;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Helper-backed drag targets must be named entities.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Helper-backed drop targets must be named entities.
      `),
    );
  });

  test("reject redundant 2d droppable and goalZone helpers", async () => {
    document = await parse(`
      entity {
        children [{
          name slot;
          components [
            droppable;
            goalZone;
            rect 20 20;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        goalZone already implies droppable semantics. Use either droppable or goalZone, not both.
      `),
    );
  });

  test("accept cross-entity state assignment in 2d", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
        };{
          name panel;
          systems [
            set token.state.placed true;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject 2d enter and exit events on entities without overlap shape support", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            area;
          ];
          events [
            entered enter slot {
              log "entered";
            };
          ];
        };{
          name slot;
          components [
            rect 20 20;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'token' requires a sprite, rect, circle, or polygon component for enter/exit events.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'slot' requires an area component for enter/exit events.
      `),
    );
  });

  test("reject duplicate sound options", async () => {
    document = await parse(`
      entity {
        systems [
          bgm soundController theme volume 0.5 speed 1 volume 0.75;
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sound option: volume
      `),
    );
  });

  test("reject duplicate outline options", async () => {
    document = await parse(`
      entity {
        components [
          outline 2 color "#fff" opacity 0.5 color "#000";
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate outline option: color
      `),
    );
  });

  test("reject 2d overlaps on entities without overlap shapes", async () => {
    document = await parse(`
      entity {
        children [
          {
            name player;
            components [
              area;
            ];
          };
          {
            name goal;
            components [
              area;
              rect 20 20;
            ];
          };
        ];
        systems [
          if overlaps(player, goal) {
            log "hit";
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'player' requires a sprite, rect, circle, or polygon component for area.
      `),
    );
  });

  test("reject locals referenced before declaration in systems", async () => {
    document = await parse(`
      entity {
        systems [
          set local count (local count + 1);
          let count 10;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Unknown local binding: count
      `),
    );
  });

  test("reject locals used inside components", async () => {
    document = await parse(`
      entity {
        components [
        // TODO
          rotate local count;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Locals are not available in components: count
      `),
    );
  });

  test("reject entity member access when the target entity lacks the required component", async () => {
    document = await parse(`
      entity {
        systems [
          rotateBy root.angle;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'root' requires a rotate component for this access.
      `),
    );
  });

  test("reject invalid vector axis access on entities", async () => {
    document = await parse(`
      entity {
        components [
          pos vec2(1, 2);
        ];
        systems [
          rotateBy root.pos.branch;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Unknown vector axis: branch. Expected x or y.
      `),
    );
  });

  test("reject accessing sound controller methods without ()", async () => {
    document = await parse(`
      entity {
        systems [
          music soundController theme;
          set music.time 1;
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Sound controller member 'time' must be called as time().
      `),
    );
  });

  test("reject calling sound controller properties with ()", async () => {
    document = await parse(`
      entity {
        systems [
          music soundController theme;
          if music.volume() {
            setVolume 1;
          };
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Sound controller member 'volume' is a property and cannot be called.
      `),
    );
  });

  test("reject boolean controller refs in scalar contexts", async () => {
    document = await parse(`
      entity {
        systems [
          music soundController theme;
          rotateBy music.paused;
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expected scalar expression, got boolean.
      `),
    );
  });

  test("reject scalar controller refs in boolean contexts", async () => {
    document = await parse(`
      entity {
        systems [
          music soundController theme;
          if music.time() {
            setVolume 1;
          };
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expected boolean expression, got scalar.
      `),
    );
  });

  test("reject boolean-like controller refs in local scalar assignments", async () => {
    document = await parse(`
      entity {
        systems [
          music soundController theme;
          let speed 1;
          set local speed music.paused;
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expecting token of type
      `),
    );
  });

  test("reject call arguments that do not match target method contracts", async () => {
    document = await parse(`
      entity {
        events [
          pulse update {
            entity root.destroy(vec2(1, 2));
            controller music.seek("later");
          };
        ];
        systems [
          music soundController theme;
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expected 0 call argument(s), got 1.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expected argument 1 to be scalar.
      `),
    );
  });
});
