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
    expect(tokenLowered.dragSource?.sources).toHaveLength(1);
    expect(tokenLowered.dropTarget).toBeUndefined();
    expect(slotLowered.dropTarget?.sources).toHaveLength(1);
    expect(slotLowered.goalTarget?.sources).toHaveLength(1);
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

  test("lowers 3d movement helpers before code generation", async () => {
    const document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
          ];
          systems [
            moveBy vec3(1, 2, 3);
            if true {
              moveTo vec3(4, 5, 6);
              rotateBy vec3(7, 8, 9);
            };
          ];
        };];
      };
    `);

    const [token] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(token);

    expect(lowered.declarationSystems).toHaveLength(0);
    expect(lowered.executionSystems.map((statement) => statement.kind)).toEqual(["moveBy", "if"]);
    expect(lowered.executionSystems[1]).toMatchObject({
      kind: "if",
      thenBranch: [{ kind: "moveTo" }, { kind: "rotateBy" }],
    });
  });

  test("lowers 3d sound helpers before code generation", async () => {
    const document = await parse(`
      models [orb "orb.glb"];
      sounds [collect "collect.mp3", hum "hum.mp3"];
      entity {
        children [{
          name token;
          components [
            model orb;
          ];
          systems [
            ambience soundController hum loop volume 0.25;
            playSoundOnce collect paused speed 1.5;
            pauseSound ambience;
            resumeSound ambience;
            toggleSound ambience;
            setVolume 0.75;
          ];
        };];
      };
    `);

    const [token] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(token);

    expect(lowered.declarationSystems).toMatchObject([
      {
        kind: "createSoundController",
        name: "ambience",
        sound: "hum",
        options: { loop: true, volume: expect.anything() },
      },
    ]);
    expect(lowered.executionSystems.map((statement) => statement.kind)).toEqual([
      "playSoundOnce",
      "setSoundPaused",
      "setSoundPaused",
      "toggleSoundPaused",
      "setMasterVolume",
    ]);
  });

  test("lowers 3d call and set helpers before code generation", async () => {
    const document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          state [
            scalar score 0;
          ];
          components [
            model orb;
          ];
          systems [
            let counter 10;
            set local counter (local counter + 1);
            set state.score 5;
            entity token.destroy();
          ];
        };];
      };
    `);

    const [token] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(token);

    expect(lowered.executionSystems.map((statement) => statement.kind)).toEqual([
      "declareLocal",
      "assignLocal",
      "assignStateMember",
      "callEntity",
    ]);
  });
});
