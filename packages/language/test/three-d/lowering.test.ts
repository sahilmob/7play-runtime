import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import { lower3DEntity } from "@/three-d/lowering/analysis";
import { lower3DStatements } from "@/three-d/lowering/statements";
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
          state [
            boolean dragging false;
          ];
          components [
            draggable dragging dragging;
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
    expect(tokenLowered.interactions.hasPointerTargetEvents).toBe(false);
    expect(slotLowered.interactions.hasPointerTargetEvents).toBe(false);
    expect(tokenLowered.transforms.available.pos).toBe(true);
    expect(slotLowered.transforms.available.scale).toBe(true);
    expect(tokenLowered.interactions.dragSource?.sources).toHaveLength(1);
    expect(tokenLowered.interactions.dragSource?.draggingBindingName).toBe("dragging");
    expect(tokenLowered.interactions.dropTarget).toBeUndefined();
    expect(slotLowered.interactions.dropTarget?.sources).toHaveLength(1);
    expect(slotLowered.interactions.goalTarget?.sources).toHaveLength(1);
  });

  test("lowers sourceZone and buildZone into distinct helper roles", async () => {
    const document = await parse(`
      models [orb "orb.glb", crate "crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar availableUnits 2;
          ];
          components [
            sourceZone stock availableUnits;
            model crate;
          ];
        };{
          name site;
          state [
            scalar fillAmount 0;
            scalar requiredFill 2;
            boolean unlocked false;
            boolean hovered false;
          ];
          components [
            buildZone progress fillAmount goal requiredFill complete unlocked hovered hovered;
            model crate;
          ];
        };];
      };
    `);

    const [source, site] = document.parseResult.value.root.children;
    const sourceLowered = lower3DEntity(source);
    const siteLowered = lower3DEntity(site);

    expect(sourceLowered.interactions.sourceZone?.sources).toHaveLength(1);
    expect(sourceLowered.interactions.sourceZone?.stockBindingName).toBe("availableUnits");
    expect(sourceLowered.interactions.buildZone).toBeUndefined();
    expect(siteLowered.interactions.buildZone?.sources).toHaveLength(1);
    expect(siteLowered.interactions.buildZone?.progressBindingName).toBe("fillAmount");
    expect(siteLowered.interactions.buildZone?.goalBindingName).toBe("requiredFill");
    expect(siteLowered.interactions.buildZone?.completeBindingName).toBe("unlocked");
    expect(siteLowered.interactions.buildZone?.hoveredBindingName).toBe("hovered");
    expect(siteLowered.interactions.sourceZone).toBeUndefined();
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

    expect(lowered.interactions.hasPointerTargetEvents).toBe(true);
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

  test("lowers 3d transfer helpers before code generation", async () => {
    const document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar stock 2;
          ];
          components [
            sourceZone stock stock;
            model crate;
          ];
          events [
            collect enter carrier {
              collectFor carrier;
            };
          ];
        };{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          events [
            deposit enter carrier {
              receiveFrom carrier;
            };
          ];
        };{
          name carrier;
          state [
            scalar carried 0;
            scalar capacity 2;
          ];
          components [
            draggable;
            carrier carried carried capacity capacity;
            model worker;
          ];
        };];
      };
    `);

    const [source, site, carrier] = document.parseResult.value.root.children;
    const sourceLowered = lower3DEntity(source);
    const siteLowered = lower3DEntity(site);
    const carrierLowered = lower3DEntity(carrier);

    expect(sourceLowered.executionSystems).toEqual([]);
    expect(siteLowered.executionSystems).toEqual([]);
    expect(lower3DStatements(source.events[0].callbacks, source)).toMatchObject([
      {
        kind: "collectInto",
        worker: "carrier",
        carriedBinding: "carried",
        capacityBinding: "capacity",
        stockBinding: "stock",
      },
    ]);
    expect(lower3DStatements(site.events[0].callbacks, site)).toMatchObject([
      {
        kind: "depositInto",
        worker: "carrier",
        carriedBinding: "carried",
        progressBinding: "progress",
        goalBinding: "goal",
      },
    ]);
    expect(carrierLowered.interactions.carrier?.carriedBindingName).toBe("carried");
    expect(carrierLowered.interactions.carrier?.capacityBindingName).toBe("capacity");
  });

  test("lowers 3d completeBuild helper before code generation", async () => {
    const document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          systems [
            completeBuild;
          ];
        };];
      };
    `);

    const [site] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(site);

    expect(lowered.executionSystems).toMatchObject([
      {
        kind: "completeBuild",
        progressBinding: "progress",
        goalBinding: "goal",
        completeBinding: "complete",
      },
    ]);
  });

  test("lowers 3d unlockOnComplete helper before code generation", async () => {
    const document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          systems [
            completeBuild;
            unlockOnComplete nextSite;
          ];
        };{
          name nextSite;
          state [
            boolean unlocked false;
          ];
          components [
            activatable unlocked unlocked;
            model crate;
            visible state.unlocked;
          ];
        };];
      };
    `);

    const [site] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(site);

    expect(lowered.executionSystems).toMatchObject([
      {
        kind: "completeBuild",
        progressBinding: "progress",
        goalBinding: "goal",
        completeBinding: "complete",
      },
      {
        kind: "unlockOnComplete",
        completeBinding: "complete",
        target: "nextSite",
        targetBinding: "unlocked",
      },
    ]);
  });

  test("lowers 3d revealOnComplete helper before code generation", async () => {
    const document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name site;
          state [
            scalar progress 0;
            scalar goal 2;
            boolean complete false;
          ];
          components [
            buildZone progress progress goal goal complete complete;
            model crate;
          ];
          systems [
            completeBuild;
            revealOnComplete reward;
          ];
        };{
          name reward;
          components [
            revealable;
            model crate;
          ];
        };];
      };
    `);

    const [site] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(site);

    expect(lowered.executionSystems).toMatchObject([
      {
        kind: "completeBuild",
        progressBinding: "progress",
        goalBinding: "goal",
        completeBinding: "complete",
      },
      {
        kind: "revealOnComplete",
        completeBinding: "complete",
        target: "reward",
      },
    ]);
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
