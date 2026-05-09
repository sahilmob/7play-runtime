import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import {
  checkProgramDocument,
  createLanguageTestServices,
  formatDiagnostics,
} from "./test-utils.js";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  ({ parse } = await createLanguageTestServices({ validation: true }));
});

describe("Validating", () => {
  test("check no errors", async () => {
    document = await parse(`
      entity {
        name root;
        events [childA keyPress space {
          log "pressed";
        };];
      };
      sprites [hero "hero.png";];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toHaveLength(0);
  });

  test("reject duplicate sprite names", async () => {
    document = await parse(`
      entity {
        name root;
      };
      sprites [hero "hero.png"; hero "hero-2.png";];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sprite name: hero
      `),
    );
  });

  test("warn on duplicate sprite src", async () => {
    document = await parse(`
      entity {
        name root;
      };
      sprites [hero "hero.png"; enemy "hero.png";];
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sprite src: hero.png
      `),
    );
  });

  test("reject duplicate child names", async () => {
    document = await parse(`
      entity {
        name root;
        children [
          entity {
            name player;
          };
          entity {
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

  test("reject duplicate event names", async () => {
    document = await parse(`
      entity {
        name root;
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
});
