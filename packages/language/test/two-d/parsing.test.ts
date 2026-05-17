import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import { checkProgramDocument, createLanguageTestServices, namesOf } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

function rootName(document: LangiumDocument<Program>): string {
  return document.parseResult.value.root.name ?? "root";
}

beforeAll(async () => {
  ({ parse } = await createLanguageTestServices());
});

describe("Parsing tests", () => {
  test("parse simple program", async () => {
    document = await parse(`
      config {
        background "blue";
      };
      entity {
        components [sprite hero; anchor center; dir vec2(10, 20);];
        systems [log "hello";];
        events [eventA keyPress space {
          log "pressed";
        };];
      };
      sprites [hero "hero.png"];
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${rootName(document)}
          Children:
            ${namesOf(document.parseResult.value.root.children)}
          Events:
            ${namesOf(document.parseResult.value.root.events)}
          Sprites:
            ${namesOf(document.parseResult.value.sprites?.items ?? [])}
        `,
    ).toBe(s`
      Root:
        root
      Children:
        
      Events:
        eventA
      Sprites:
        hero
    `);
  });

  test("parse program with reordered top-level sections", async () => {
    document = await parse(`
      sprites [hero "hero.png"];
      entity {
        components [anchor center; dir vec2(10, 20);];
        systems [log "hello";];
        events [eventA keyPress space {
          log "pressed";
        };];
      };
      config {
        background "blue";
      };
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${rootName(document)}
          Children:
            ${namesOf(document.parseResult.value.root.children)}
          Events:
            ${namesOf(document.parseResult.value.root.events)}
          Sprites:
            ${namesOf(document.parseResult.value.sprites?.items ?? [])}
          Background:
            ${document.parseResult.value.config?.background}
        `,
    ).toBe(s`
      Root:
        root
      Children:
        
      Events:
        eventA
      Sprites:
        hero
      Background:
        blue
    `);
  });

  test("parse entity with reordered sections", async () => {
    document = await parse(`
      entity {
        events [eventA keyPress space {
          log "pressed";
        };];
        systems [log "hello";];
        components [anchor center; dir vec2(10, 20);];
      };
      config {
        background "blue";
      };
      sprites [hero "hero.png"];
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${rootName(document)}
          Events:
            ${namesOf(document.parseResult.value.root.events)}
          Components:
            ${document.parseResult.value.root.components.map((component) => component.$type).join("\n  ")}
          Systems:
            ${document.parseResult.value.root.systems.map((system) => system.$type).join("\n  ")}
        `,
    ).toBe(s`
      Root:
        root
      Events:
        eventA
      Components:
        AnchorComponent
          DirComponent
      Systems:
        DebugLogSystem
    `);
  });

  test("parse entity with name after sections", async () => {
    document = await parse(`
      entity {
        components [anchor center; dir vec2(10, 20);];
        events [eventA keyPress space {
          log "pressed";
        };];
        systems [log "hello";];
      };
      sprites [hero "hero.png"];
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${rootName(document)}
          Events:
            ${namesOf(document.parseResult.value.root.events)}
          Components:
            ${document.parseResult.value.root.components.map((component) => component.$type).join("\n  ")}
          Systems:
            ${document.parseResult.value.root.systems.map((system) => system.$type).join("\n  ")}
        `,
    ).toBe(s`
      Root:
        root
      Events:
        eventA
      Components:
        AnchorComponent
          DirComponent
      Systems:
        DebugLogSystem
    `);
  });

  test("parse reordered sound and outline options", async () => {
    document = await parse(`
      entity {
        children [{
          name childEntity;
          components [outline 2 opacity 0.5 color "#ffffff";];
        };];
        systems [bgm soundController theme speed 2 volume 0.5 paused loop;];
      };
      sounds [theme "theme.mp3"];
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${rootName(document)}
          Child Components:
            ${document.parseResult.value.root.children[0]?.components.map((component) => component.$type).join("\n  ")}
          Systems:
            ${document.parseResult.value.root.systems.map((system) => system.$type).join("\n  ")}
          Sounds:
            ${namesOf(document.parseResult.value.sounds?.items ?? [])}
        `,
    ).toBe(s`
      Root:
        root
      Child Components:
        OutlineComponent
      Systems:
        SoundControllerSystem
      Sounds:
        theme
    `);
  });

  test("parse entity state declarations with string refs", async () => {
    document = await parse(`
      entity {
        state [
          scalar score 0;
          boolean collected false;
          string label "Tap me";
        ];
        components [
          text state.label;
        ];
        systems [
          if !state.collected {
            set state.score (state.score + 1);
          };
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse cross-entity state refs", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
        };{
          name panel;
          components [
            visible token.state.placed;
            text "Placed";
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse cross-entity state assignment", async () => {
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

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 2d overlap expressions", async () => {
    document = await parse(`
      entity {
        children [{
          name player;
          components [
            area;
            rect 32 32;
          ];
        };{
          name goal;
          components [
            area;
            circle 16;
          ];
        };];
        systems [
          if overlaps(player, goal) {
            log "hit";
          };
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 2d enter and exit events", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            draggable;
            sprite bean;
          ];
          events [
            entered enter slot {
              log "entered";
            };
            exited exit slot {
              log "exited";
            };
          ];
        };{
          name slot;
          components [
            droppable;
            rect 20 20;
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 2d drag-drop helper components", async () => {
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
            droppable;
            rect 20 20;
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 2d time builtin in visibility and update flow", async () => {
    document = await parse(`
      entity {
        children [{
          name prompt;
          components [
            visible time < 2;
            text "Tap";
          ];
          events [
            tick update {
              if time > 1.5 {
                log concat ["time=", fixed (time) 1];
              };
            };
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 2d drag lifecycle with pointer access", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            area;
            sprite bean;
            pos vec2(0, 0);
          ];
          events [
            pick dragStart {
              log "pick";
            };
            follow dragMove {
              moveTo pointer;
            };
            drop dragEnd {
              if pointer.x > 10 {
                moveBy vec2(1, 0);
              };
            };
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });
});
