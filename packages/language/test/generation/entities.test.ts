import type { LangiumDocument } from "langium";
import { it, describe, beforeAll } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/entities", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate root entity", async () => {
    document = await parse(`
        entity {
            name root;
            systems [log "hello";];
            events [jump keyPress space {
                log "jumped";
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.debug.log("hello");
const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
`,
    );
  });

  it("should generate child entity", async () => {
    document = await parse(`
        entity {
            name root;
            systems [log "hello";];
            events [jump keyPress space {
                log "jumped";
            };];
            children [entity {
                name childEntity;
                components [dir 10 20; anchor center;];
                events [jump keyPress space {
                log "jumped";
            };];
            }]

        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.debug.log("hello");
const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
const childEntity = root.add([{ dir: root.vec2(10, 20) }, root.anchor("center")]);
const jump = childEntity.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
`,
    );
  });
});
