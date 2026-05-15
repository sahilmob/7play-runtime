import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program } from "@7play/language";
import { lower2DEntity } from "@/two-d/lowering/analysis";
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

    expect(tokenLowered.components.area).toBeDefined();
    expect(slotLowered.components.area).toBeDefined();
    expect(tokenLowered.interactions.dragSource?.sources).toHaveLength(1);
    expect(tokenLowered.interactions.dropTarget).toBeUndefined();
    expect(slotLowered.interactions.dropTarget?.sources).toHaveLength(1);
    expect(slotLowered.interactions.goalTarget?.sources).toHaveLength(1);
    expect(tokenLowered.interactions.hasPointerTargetEvents).toBe(false);
    expect(slotLowered.interactions.hasPointerTargetEvents).toBe(false);
    expect(tokenLowered.components.hasShape).toBe(true);
    expect(slotLowered.components.hasShape).toBe(true);
    expect(tokenLowered.interactions.hasDragEvents).toBe(false);
    expect(slotLowered.components.available.width).toBe(true);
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
    const area = lower2DEntity(player).components.area;

    expect(area).toBeDefined();
    expect(area?.sources).toHaveLength(1);
    expect(lower2DEntity(player).components.hasShape).toBe(true);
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

    expect(lowered.interactions.hasDragEvents).toBe(true);
    expect(lowered.interactions.hasPointerTargetEvents).toBe(true);
  });

  test("lowers movement helpers before code generation", async () => {
    const document = await parse(`
      entity {
        children [{
          name player;
          systems [
            arrowKeysMovement 120;
            constantVelocity vec2(1, 2);
            moveBy vec2(3, 4);
            moveTo vec2(5, 6);
            rotateBy 7;
            spin 8;
          ];
        };];
      };
    `);

    const [player] = document.parseResult.value.root.children;
    const lowered = lower2DEntity(player);

    expect(lowered.declarationSystems).toHaveLength(0);
    expect(lowered.executionSystems.map((statement) => statement.kind)).toEqual([
      "onUpdate",
      "onUpdate",
      "moveBy",
      "moveTo",
      "rotateBy",
      "onUpdate",
    ]);
    expect(lowered.executionSystems[0]).toMatchObject({
      kind: "onUpdate",
      body: [
        { kind: "declareLocalVec2" },
        { kind: "setVec2AxisOnKeyDown" },
        { kind: "setVec2AxisOnKeyDown" },
        { kind: "setVec2AxisOnKeyDown" },
        { kind: "setVec2AxisOnKeyDown" },
        { kind: "moveByNormalizedVec2IfNonZero" },
      ],
    });
    expect(lowered.executionSystems[1]).toMatchObject({
      kind: "onUpdate",
      body: [{ kind: "moveBy" }],
    });
    expect(lowered.executionSystems[5]).toMatchObject({
      kind: "onUpdate",
      body: [{ kind: "rotateByDelta" }],
    });
  });

  test("lowers sound helpers before code generation", async () => {
    const document = await parse(`
      entity {
        children [{
          name player;
          systems [
            ambience soundController hum loop volume 0.25;
            playSoundOnce collect paused speed 1.25;
            pauseSound ambience;
            resumeSound ambience;
            toggleSound ambience;
            setVolume 0.5;
          ];
        };];
      };
      sounds [collect "collect.mp3", hum "hum.mp3"];
    `);

    const [player] = document.parseResult.value.root.children;
    const lowered = lower2DEntity(player);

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

  test("lowers call and set helpers before code generation", async () => {
    const document = await parse(`
      entity {
        state [
          scalar score 0;
        ];
        events [
          pulse update {
            log "tick";
          };
        ];
        systems [
          bgm soundController theme loop;
          let counter 10;
          set local counter (local counter + 1);
          set state.score 5;
          set bgm.paused true;
          entity root.destroy();
          event pulse.cancel();
          controller bgm.seek(2);
        ];
      };
      sounds [theme "theme.mp3"];
    `);

    const lowered = lower2DEntity(document.parseResult.value.root);

    expect(lowered.declarationSystems.map((statement) => statement.kind)).toEqual([
      "createSoundController",
    ]);
    expect(lowered.executionSystems.map((statement) => statement.kind)).toEqual([
      "declareLocal",
      "assignLocal",
      "assignStateMember",
      "assignSoundControllerMember",
      "callEntity",
      "callEvent",
      "callController",
    ]);
  });
});
