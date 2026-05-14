import type { LangiumDocument } from "langium";
import { it, describe, beforeAll, expect } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/index", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate root", async () => {
    document = await parse(`
        entity {
        };
        config {
            background "blue";
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"background":"blue","global":false});
`,
    );
  });

  it("should use the implicit root binding for builtin scalars", async () => {
    document = await parse(`
        entity {
            systems [
              setVolume (width / 2);
              rotateBy (dt * 10);
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});
root.setVolume(root.width() / 2);
root.angle += root.dt() * 10;
`,
    );
  });

  it("should generate time as an implicit root builtin scalar", async () => {
    document = await parse(`
        entity {
            systems [
              if time > 2 {
                rotateBy (time * 10);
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
if (root.time() > 2) {
  root.angle += root.time() * 10;
}
`,
    );
  });

  it("should generate overlap checks for named entities", async () => {
    document = await parse(`
        entity {
          children [
            {
              name player;
              components [
                area;
                rect 20 20;
              ];
            };
            {
              name goal;
              components [
                area;
                circle 12;
              ];
            };
          ];
          systems [
            if overlaps(player, goal) {
              log "hit";
            };
          ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(result).toContain("player.isColliding(goal)");
    expect(result).toContain("root.add([root.area(), root.rect(20, 20)])");
    expect(result).toContain("root.add([root.area(), root.circle(12)])");
  });
});
