import { beforeAll, describe, expect, test } from "vitest";
import { EmptyFileSystem, type LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { parseHelper } from "langium/test";
import type { Diagnostic } from "vscode-languageserver-types";
import type { Program } from "@7play/language";
import { createSevenPlayServices, isProgram } from "@7play/language";

let services: ReturnType<typeof createSevenPlayServices>;
let parse: ReturnType<typeof parseHelper<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  services = createSevenPlayServices(EmptyFileSystem);
  const doParse = parseHelper<Program>(services.SevenPlay);
  parse = (input: string) => doParse(input, { validation: true });
});

describe("Validating", () => {
  test("check no errors", async () => {
    document = await parse(`
      entity {
        root;
        childA keyPress space {
          log "pressed";
        };
      };
      sprite { hero; "hero.png"; };
        `);

    expect(
      checkDocumentValid(document) || document?.diagnostics?.map(diagnosticToString)?.join("\n"),
    ).toHaveLength(0);
  });

  test("reject duplicate sprite names", async () => {
    document = await parse(`
      entity {
        root;
      };
      sprite { hero; "hero.png"; };
      sprite { hero; "hero-2.png"; };
        `);

    expect(
      checkDocumentValid(document) || document?.diagnostics?.map(diagnosticToString)?.join("\n"),
    ).toEqual(
      expect.stringContaining(s`
        Duplicate sprite name: hero
            `),
    );
  });

  test("warn on duplicate sprite src", async () => {
    document = await parse(`
      entity {
        root;
      };
      sprite { hero; "hero.png"; };
      sprite { enemy; "hero.png"; };
    `);

    expect(
      checkDocumentValid(document) || document?.diagnostics?.map(diagnosticToString)?.join("\n"),
    ).toEqual(
      expect.stringContaining(s`
        Duplicate sprite src: hero.png
      `),
    );
  });

  test("reject duplicate child names", async () => {
    document = await parse(`
      entity {
        root;
        entity {
          player;
        };
        entity {
          player;
        };
      };
    `);

    expect(
      checkDocumentValid(document) || document?.diagnostics?.map(diagnosticToString)?.join("\n"),
    ).toEqual(
      expect.stringContaining(s`
        Duplicate child name: player
      `),
    );
  });

  test("reject duplicate event names", async () => {
    document = await parse(`
      entity {
        root;
        jump keyPress space {
          log "a";
        };
        jump keyPress enter {
          log "b";
        };
      };
    `);

    expect(
      checkDocumentValid(document) || document?.diagnostics?.map(diagnosticToString)?.join("\n"),
    ).toEqual(
      expect.stringContaining(s`
        Duplicate event name: jump
      `),
    );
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

function diagnosticToString(d: Diagnostic) {
  return `[${d.range.start.line}:${d.range.start.character}..${d.range.end.line}:${d.range.end.character}]: ${d.message}`;
}
