import { beforeAll, describe, expect, test } from "vitest";
import { EmptyFileSystem, type LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { parseHelper } from "langium/test";
import type { Program } from "@7play/language";
import { createSevenPlayServices, isProgram } from "@7play/language";

let services: ReturnType<typeof createSevenPlayServices>;
let parse: ReturnType<typeof parseHelper<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  services = createSevenPlayServices(EmptyFileSystem);
  parse = parseHelper<Program>(services.SevenPlay);
});

describe("Parsing tests", () => {
  test("parse simple program", async () => {
    document = await parse(`
      config {
        "blue";
      };
      entity {
        root;
        eventA keyPress space {
          log "pressed";
        };
        anchor center;
        dir 10 20;
        log "hello";
      };
      sprite { hero; "hero.png"; };
        `);

    expect(
      checkDocumentValid(document) ||
        s`
          Root:
            ${document.parseResult.value.root.name}
          Children:
            ${document.parseResult.value.root.children.map((c) => c.name).join("\n  ")}
          Events:
            ${document.parseResult.value.root.events.map((e) => e.name).join("\n  ")}
          Sprites:
            ${document.parseResult.value.sprites.map((sprite) => sprite.name).join("\n  ")}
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
});

function checkDocumentValid(document: LangiumDocument): string | undefined {
  return (
    (document.parseResult.parserErrors.length &&
      s`
        Parser errors:
          ${document.parseResult.parserErrors.map((e) => e.message).join("\n  ")}
    `) ||
    (document.parseResult.value === undefined && `ParseResult is 'undefined'.`) ||
    (!isProgram(document.parseResult.value) &&
      `Root AST object is a ${document.parseResult.value.$type}, expected a 'Program'.`) ||
    undefined
  );
}
