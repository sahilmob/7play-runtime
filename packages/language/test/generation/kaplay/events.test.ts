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
            children [{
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

  it("should generate keyDown event", async () => {
    document = await parse(`
        entity {
            name root;
            events [moveLeft keyDown left {
                log "moving";
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const moveLeft = root.onKeyDown("left", () => {
             root.debug.log("moving");
         });
`,
    );
  });

  it("should generate keyPressRepeat event", async () => {
    document = await parse(`
        entity {
            name root;
            events [fire keyPressRepeat enter {
                log "repeat";
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const fire = root.onKeyPressRepeat("enter", () => {
             root.debug.log("repeat");
         });
`,
    );
  });

  it("should generate touchStart, draw, and update events", async () => {
    document = await parse(`
        entity {
            name root;
            events [
                touch touchStart {
                    log "touched";
                };
                drawHud draw {
                    log "draw";
                };
                tick update {
                    log "tick";
                };
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const touch = root.onTouchStart(() => {
             root.debug.log("touched");
         });
const drawHud = root.onDraw(() => {
             root.debug.log("draw");
         });
const tick = root.onUpdate(() => {
             root.debug.log("tick");
         });
`,
    );
  });
});
