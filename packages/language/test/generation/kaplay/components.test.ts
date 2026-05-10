import type { LangiumDocument } from "langium";
import { it, describe, beforeAll } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/components", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate dir and anchor components", async () => {
    document = await parse(`
        entity {
            name root;
            children [entity {
                name childEntity;
                components [dir 10 20; anchor center;];
            };];
            }];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([{ dir: root.vec2(10, 20) }, root.anchor("center")]);

`,
    );
  });

  it("should generate bind sprite component", async () => {
    document = await parse(`
        entity {
            name root;
            children [entity {
                name childEntity;
                components [sprite hero;];
            };];
            }];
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
const childEntity = root.add([root.sprite("hero")]);
`,
    );
  });
});
