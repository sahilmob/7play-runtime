import type { LangiumDocument } from "langium";
import { it, describe, beforeAll } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/event", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should bind root event", async () => {
    document = await parse(`
        entity {
            name root;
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

const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
`,
    );
  });

  it("should bind child entity event", async () => {
    document = await parse(`
        entity {
            name root;
            events [jump keyPress space {
                log "jumped";
            };];
            children [entity {
                name childEntity;
                events [jump keyPress space {
                log "jumped";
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

const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
const childEntity = root.add([]);
const jump = childEntity.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
`,
    );
  });

  it("should generate keyPress event", async () => {
    document = await parse(`
        entity {
            name root;
            events [jump keyPress space {
                log "jumped";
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

const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
`,
    );
  });
});
