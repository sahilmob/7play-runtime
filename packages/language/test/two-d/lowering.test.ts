import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import { lower2DEntity } from "@/two-d/lowering";
import { createLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;

beforeAll(async () => {
  ({ parse } = await createLanguageTestServices({ validation: true }));
});

describe("two-d/lowering", () => {
  test("lowers drag-drop helpers to area", async () => {
    const document = await parse(`
      entity {
        children [{
          name token;
          components [
            draggable;
            sprite bean;
          ];
        };{
          name slot;
          components [
            goalZone;
            rect 20 20;
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    const [token, slot] = document.parseResult.value.root.children;
    const tokenLowered = lower2DEntity(token);
    const slotLowered = lower2DEntity(slot);

    expect(tokenLowered.area).toBeDefined();
    expect(slotLowered.area).toBeDefined();
    expect(tokenLowered.hasPointerTargetEvents).toBe(false);
    expect(slotLowered.hasPointerTargetEvents).toBe(false);
    expect(tokenLowered.hasShape).toBe(true);
    expect(slotLowered.hasShape).toBe(true);
    expect(tokenLowered.hasDragEvents).toBe(false);
    expect(slotLowered.hasRect).toBe(true);
  });

  test("preserves explicit area as the same lowered primitive", async () => {
    const document = await parse(`
      entity {
        children [{
          name player;
          components [
            area;
            circle 10;
          ];
        };];
      };
    `);

    const [player] = document.parseResult.value.root.children;
    const area = lower2DEntity(player).area;

    expect(area).toBeDefined();
    expect(area?.sources).toHaveLength(1);
    expect(lower2DEntity(player).hasShape).toBe(true);
  });

  test("lowers pointer-target event presence", async () => {
    const document = await parse(`
      entity {
        children [{
          name token;
          components [
            draggable;
            sprite bean;
          ];
          events [
            pick dragStart {
              log "pick";
            };
          ];
        };];
      };
      sprites [bean "bean.png"];
    `);

    const [token] = document.parseResult.value.root.children;
    const lowered = lower2DEntity(token);

    expect(lowered.hasDragEvents).toBe(true);
    expect(lowered.hasPointerTargetEvents).toBe(true);
  });
});
