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
            children [{
                name childEntity;
                components [dir vec2(10, 20); anchor center;];
            };];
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
            children [{
                name childEntity;
                components [sprite hero;];
            };];
        };
        sprites [hero "./assets/hero.png"];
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

  it("should generate transform and motion components", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    pos vec2(2, 3);
                    rotate 10;
                    scale 4;
                    scale vec2(10, 20);
                    speed 10;
                    velocity vec2(6, 7);
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.pos(root.vec2(2, 3)),
  root.rotate(10),
  root.scale(4),
  root.scale(root.vec2(10, 20)),
  { speed: 10 },
  { velocity: root.vec2(6, 7) }
]);
`,
    );
  });

  it("should generate shape and color components", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    hexColor "#ffffff";
                    rgbColor 100 255 125;
                    opacity 0.5;
                    outline 2 color "#ffffff" opacity 0.5;
                    polygon [vec2(10, 20), vec2(15, 25), vec2(20, 30)];
                    circle 2;
                    rect 20 10;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
root.color("#ffffff"),
  root.color(100, 255, 125),
  root.opacity(0.5),
  root.outline(2, "#ffffff", 0.5),
  root.polygon([root.vec2(10, 20), root.vec2(15, 25), root.vec2(20, 30)]),
  root.circle(2),
  root.rect(20, 10)
]);
`,
    );
  });

  it("should generate outline options in any order", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    outline 2 opacity 0.5 color "#ffffff";
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.outline(2, "#ffffff", 0.5)
]);
`,
    );
  });

  it("should generate text components with concat and fixed expressions", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    text concat ["Time: ", fixed (3.14159) 2];
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.text("Time: " + 3.14159.toFixed(2))
]);
`,
    );
  });

  it("should lower drag-drop helpers to a single area component", async () => {
    document = await parse(`
        entity {
            children [{
                name token;
                components [draggable; sprite hero;];
            };{
                name slot;
                components [droppable; rect 20 20;];
            };];
        };
        sprites [hero "./assets/hero.png"];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});
root.loadSprite("hero", "./assets/hero.png");
const token = root.add([root.area(), root.sprite("hero")]);
const slot = root.add([root.area(), root.rect(20, 20)]);
`,
    );
  });

  it("should escape kaplay styled-text brackets in rendered text", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    text "[space] play";
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.text("\\\\[space\\\\] play")
]);
`,
    );
  });

  it("should generate scalar expressions in components", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    pos vec2((1 + 2), (10 - 3));
                    rotate (2 * 5);
                    circle (9 / 3);
                    text concat ["W: ", fixed (width) 0];
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.pos(root.vec2(1 + 2, 10 - 3)),
  root.rotate(2 * 5),
  root.circle(9 / 3),
  root.text("W: " + root.width().toFixed(0))
]);
`,
    );
  });

  it("should generate entity references in components", async () => {
    document = await parse(`
        entity {
            components [
                rotate 0;
                pos vec2(1, 2);
                velocity vec2(3, 4);
            ];
            children [{
                name childEntity;
                components [
                    rotate root.angle;
                    scale vec2(root.pos.x, root.pos.y);
                    velocity root.velocity;
                    text concat ["X: ", fixed (root.pos.x) 0];
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.rotate(root.angle),
  root.scale(root.vec2(root.pos.x, root.pos.y)),
  { velocity: root.velocity },
  root.text("X: " + root.pos.x.toFixed(0))
]);
`,
    );
  });

  it("should generate fixed with parenthesized composite scalar expressions", async () => {
    document = await parse(`
        entity {
            children [{
                name childEntity;
                components [
                    text concat ["Value: ", fixed ((1 + 2) * 3) 0];
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([
  root.text("Value: " + ((1 + 2) * 3).toFixed(0))
]);
`,
    );
  });
});
