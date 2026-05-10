import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import { checkProgramDocument, createLanguageTestServices, namesOf } from "./test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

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
        name root;
        components [sprite hero; anchor center; dir 10 20;];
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
            ${document.parseResult.value.root.name}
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
        name root;
        components [anchor center; dir 10 20;];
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
            ${document.parseResult.value.root.name}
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
        name root;
        events [eventA keyPress space {
          log "pressed";
        };];
        systems [log "hello";];
        components [anchor center; dir 10 20;];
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
            ${document.parseResult.value.root.name}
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
        components [anchor center; dir 10 20;];
        events [eventA keyPress space {
          log "pressed";
        };];
        name root;
        systems [log "hello";];
      };
      sprites [hero "hero.png"];
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${document.parseResult.value.root.name}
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
        name root;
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
            ${document.parseResult.value.root.name}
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
});
