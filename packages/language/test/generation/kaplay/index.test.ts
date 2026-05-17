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

  it("should generate drag lifecycle handlers with pointer access", async () => {
    document = await parse(`
        entity {
          children [
            {
              name token;
              components [
                draggable;
                sprite bean;
                pos vec2(10, 10);
              ];
              events [
                pick dragStart {
                  log "pick";
                };
                follow dragMove {
                  moveTo pointer;
                };
                drop dragEnd {
                  if pointer.x > 20 {
                    moveBy vec2(1, 0);
                  };
                };
              ];
            };
          ];
        };
        sprites [bean "bean.png"];
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(result).toContain("const dragState_token = { active: false };");
    expect(result).toContain("token.onTouchStart(() => {");
    expect(result).toContain("root.onTouchMove(() => {");
    expect(result).toContain("root.onTouchEnd(() => {");
    expect(result).toContain("token.pos = root.toWorld(root.mousePos())");
    expect(result).toContain("root.toWorld(root.mousePos()).x > 20");
  });

  it("should generate cross-entity state reads", async () => {
    document = await parse(`
        entity {
          children [
            {
              name token;
              state [
                boolean placed false;
              ];
            };
            {
              name panel;
              components [
                visible token.state.placed;
                text "Placed";
              ];
            };
          ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(result).toContain("const token_state = {};");
    expect(result).toContain("token_state.placed = false");
    expect(result).toContain("panel.hidden = !(token_state.placed)");
  });

  it("should generate cross-entity state writes", async () => {
    document = await parse(`
        entity {
          children [
            {
              name token;
              state [
                boolean placed false;
              ];
            };
            {
              name panel;
              systems [
                set token.state.placed true;
              ];
            };
          ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(result).toContain("const token_state = {};");
    expect(result).toContain("token_state.placed = false");
    expect(result).toContain("token_state.placed = true");
  });

  it("should generate 2d enter and exit lifecycle events", async () => {
    document = await parse(`
        entity {
          children [
            {
              name token;
              components [
                draggable;
                sprite bean;
              ];
              events [
                entered enter slot {
                  log "entered";
                };
                exited exit slot {
                  log "exited";
                };
              ];
            };
            {
              name slot;
              components [
                droppable;
                rect 20 20;
              ];
            };
          ];
        };
        sprites [bean "bean.png"];
    `);
    const result = generate(document.parseResult.value, "", "");
    expect(result).toContain("const overlapState_token_entered = { active: false };");
    expect(result).toContain("const overlapState_token_exited = { active: false };");
    expect(result).toContain("const __isOverlapping = token.isColliding(slot);");
    expect(result).toContain("if (__isOverlapping && !overlapState_token_entered.active) {");
    expect(result).toContain("if (!overlapState_token_exited.active) {");
  });
});
