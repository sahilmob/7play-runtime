import type { LangiumDocument } from "langium";
import { it, describe, beforeAll } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/sprites", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate sprites", async () => {
    document = await parse(`
        entity {
            name root;
        };
        sprites [hero "./assets/hero.png";];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSprite("hero", "./assets/hero.png");
`,
    );
  });
});
