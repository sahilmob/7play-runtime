import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import { lower3DEntity } from "@/three-d/lowering/analysis";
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
            droppable;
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
  });

  test("does not create helper roles for plain source/build state", async () => {
    const document = await parse(`
      models [orb "orb.glb", crate "crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar availableUnits 2;
          ];
          components [
            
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
            
            model crate;
          ];
        };];
      };
    `);

    const [source, site] = document.parseResult.value.root.children;
    const sourceLowered = lower3DEntity(source);
    const siteLowered = lower3DEntity(site);

    expect(sourceLowered.interactions.dropTarget).toBeUndefined();
    expect(sourceLowered.interactions.dragSource).toBeUndefined();
    expect(siteLowered.interactions.dropTarget).toBeUndefined();
    expect(siteLowered.interactions.dragSource).toBeUndefined();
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

  test("lowers 3d while overlapping systems before code generation", async () => {
    const document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      entity {
        children [{
          name source;
          state [
            scalar stock 2;
          ];
          components [
            
            model crate;
          ];
          systems [
            while overlapping carrier {
              set state.stock 0;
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
            
            model crate;
          ];
          systems [
            while overlapping carrier {
              set state.complete true;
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
            model worker;
          ];
        };];
      };
    `);

    const [source, site, carrier] = document.parseResult.value.root.children;
    const sourceLowered = lower3DEntity(source);
    const siteLowered = lower3DEntity(site);
    const carrierLowered = lower3DEntity(carrier);

    expect(sourceLowered.executionSystems).toMatchObject([
      {
        kind: "whileOverlapping",
        target: "carrier",
      },
    ]);
    expect(siteLowered.executionSystems).toMatchObject([
      {
        kind: "whileOverlapping",
        target: "carrier",
      },
    ]);
    expect(carrierLowered.interactions.dropTarget).toBeUndefined();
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

  test("lowers nested repeat systems and generic render statements with bare loop identifiers", async () => {
    const document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            scalar carried 3;
            scalar layerCount 2;
          ];
          components [
            model worker;
          ];
          systems [
            repeat count state.carried as stackIndex {
              repeat count state.layerCount as rowIndex {
                render prefab woodBundle with [
                  pos vec3(stackIndex, rowIndex, 0);
                  scale (1 - (stackIndex / 10));
                ];
              };
            };
          ];
        };];
      };
    `);

    const [worker] = document.parseResult.value.root.children;
    const lowered = lower3DEntity(worker);

    expect(lowered.executionSystems).toMatchObject([
      {
        kind: "repeat",
        local: "stackIndex",
        body: [
          {
            kind: "repeat",
            local: "rowIndex",
            body: [
              {
                kind: "renderTemplateInstance",
                targetKind: "prefab",
                targetName: "woodBundle",
              },
            ],
          },
        ],
      },
    ]);
  });

  test("lowers repeat each vec3 systems with typed locals", async () => {
    const document = await parse(`
      models [crate "crate.glb"];
      positions [
        boardBlueSlots [
          vec3(-1.4, 0, 1.4);
          vec3(-0.84, 0, 1.4);
        ];
      ];
      prefabs [{
        name marker;
        components [
          model crate;
        ];
      };];
      entity {
        state [
          scalar stock 2;
        ];
        systems [
          repeat each slot, index in boardBlueSlots {
            if state.stock > index {
              render prefab marker with [
                pos slot;
              ];
            };
          };
        ];
      };
    `);

    const lowered = lower3DEntity(document.parseResult.value.root);

    expect(lowered.executionSystems).toMatchObject([
      {
        kind: "repeatEachVec3",
        itemLocal: "slot",
        indexLocal: "index",
        sourceName: "boardBlueSlots",
        items: [{ $type: "Vec3LiteralExpr" }, { $type: "Vec3LiteralExpr" }],
        body: [
          {
            kind: "if",
            thenBranch: [
              {
                kind: "renderTemplateInstance",
                targetKind: "prefab",
                targetName: "marker",
              },
            ],
          },
        ],
      },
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
            set counter (counter + 1);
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
