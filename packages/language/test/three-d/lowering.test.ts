import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import { lower3DEntity } from "@/three-d/lowering";
import { createThreeDLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;

beforeAll(async () => {
  ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
});

describe("three-d/lowering", () => {
  test("keeps helper presence separate from lowered model primitive", async () => {
    const document = await parse(`
      models [orb "orb.glb", zone "zone.glb"];
      entity {
        children [{
          name token;
          components [
            draggable;
            model orb;
            pos vec3(1, 2, 3);
          ];
        };{
          name slot;
          components [
            goalZone;
            model zone;
            scale vec3(2, 2, 2);
          ];
        };];
      };
    `);

    const [token, slot] = document.parseResult.value.root.children;
    const tokenLowered = lower3DEntity(token);
    const slotLowered = lower3DEntity(slot);

    expect(tokenLowered.model).toBeDefined();
    expect(slotLowered.model).toBeDefined();
    expect(tokenLowered.hasPointerTargetEvents).toBe(false);
    expect(slotLowered.hasPointerTargetEvents).toBe(false);
    expect(tokenLowered.hasPos).toBe(true);
    expect(slotLowered.hasScale).toBe(true);
    expect(tokenLowered.interactionHelperSources).toHaveLength(1);
    expect(slotLowered.interactionHelperSources).toHaveLength(1);
  });

  test("lowers 3d pointer-target event presence", async () => {
    const document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          components [
            draggable;
            model orb;
          ];
          events [
            pick dragStart {
              log "pick";
            };
          ];
        };];
      };
    `);

    const [token] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(token);

    expect(lowered.hasPointerTargetEvents).toBe(true);
  });
});
