import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import { checkProgramDocument, createThreeDLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

beforeAll(async () => {
  ({ parse } = await createThreeDLanguageTestServices());
});

describe("three-d/parsing", () => {
  test("parse minimal 3d program", async () => {
    document = await parse(`
      config {
        background "black";
      };
      models [crate "crate.glb"];
      sounds [tap "tap.mp3"];
      entity {
        components [
          model crate;
          visible true;
          pos vec3(0, 1, 2);
          rotate vec3(0, 90, 0);
          scale vec3(1, 1, 1);
        ];
        systems [
          moveBy vec3(0, 0, 1);
          rotateBy vec3(0, 45, 0);
          bgm soundController tap loop volume 0.5;
          playSoundOnce tap volume 1;
        ];
        events [
          collect touchStart {
            log "tap";
          };
        ];
      };
    `);

    expect(
      checkProgramDocument(document) ||
        s`
          Root:
            ${document.parseResult.value.root.$type}
          Components:
            ${document.parseResult.value.root.components.map((component) => component.$type).join("\n  ")}
          Systems:
            ${document.parseResult.value.root.systems.map((system) => system.$type).join("\n  ")}
          Events:
            ${document.parseResult.value.root.events.map((event) => event.$type).join("\n  ")}
          Models:
            ${document.parseResult.value.models?.items.map((model) => model.name).join("\n  ")}
        `,
    ).toBe(s`
      Root:
        Entity3D
      Components:
        ModelComponent
          VisibleComponent
          Pos3DComponent
          Rotate3DComponent
          Scale3DComponent
      Systems:
        MoveBy3DSystem
          RotateBy3DSystem
          SoundControllerSystem
          PlaySoundOnceSystem
      Events:
        TouchStart3DEvent
      Models:
        crate
    `);
  });

  test("parse 3d program with isometric view preset", async () => {
    document = await parse(`
      config {
        background "black";
        view isometric;
        camera follow worker bounds x -4 6 z -3 3;
      };
      entity {
        children [{
          name worker;
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
    expect(document.parseResult.value.config?.view).toBe("isometric");
    expect(document.parseResult.value.config?.camera?.target.$refText).toBe("worker");
    expect(document.parseResult.value.config?.camera?.minX).toBe(-4);
    expect(document.parseResult.value.config?.camera?.maxX).toBe(6);
  });

  test("parse 3d program with hud asset config", async () => {
    document = await parse(`
      config {
        hud {
          joystick base "./joy-base.png" thumb "./joy-thumb.png" size 128;
          tutorial sprite "./swipe-sheet.png" frame 220 180 speed 6 delay 1.5;
        };
      };
      entity {};
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
    expect(
      (document.parseResult.value.config as Program3D["config"] & { hud?: unknown })?.hud,
    ).toBeTruthy();
    const hud = (
      document.parseResult.value.config as Program3D["config"] & {
        hud?: {
          joystick?: { base: string; thumb: string; size?: number };
          tutorial?: {
            sprite: string;
            frameWidth: number;
            frameHeight: number;
            speed?: number;
            delay?: number;
          };
        };
      }
    ).hud;
    expect(hud?.joystick?.base).toBe("./joy-base.png");
    expect(hud?.joystick?.thumb).toBe("./joy-thumb.png");
    expect(hud?.joystick?.size).toBe(128);
    expect(hud?.tutorial?.sprite).toBe("./swipe-sheet.png");
    expect(hud?.tutorial?.frameWidth).toBe(220);
    expect(hud?.tutorial?.frameHeight).toBe(180);
    expect(hud?.tutorial?.speed).toBe(6);
    expect(hud?.tutorial?.delay).toBe(1.5);
  });

  test("parse 3d prefabs with ring and grid spawns", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          sourceZone stock stock regrow 1 after 3.5;
          model crate;
          scale vec3(0.6, 1.4, 0.6);
        ];
        events [
          collect enter worker {
            if worker.state.dragging {
              collectFor worker;
            };
          };
        ];
      };];
      entity {
        children [{
          name worker;
          state [
            boolean dragging false;
            scalar carried 0;
            scalar capacity 2;
            scalar harvestAmount 1;
          ];
          components [
            joystick speed 3.2 moving dragging;
            carrier carried carried capacity capacity;
            collector amount harvestAmount;
            model crate;
          ];
        };{
          name forest;
          spawns [
            spawn treeNode ring center vec3(0, 0, 0) radius 4 count 6 startAngle 30;
            spawn treeNode grid origin vec3(-2, 0, -2) cols 2 rows 2 step vec3(2, 0, 2);
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
    expect(document.parseResult.value.prefabs?.items[0]?.name).toBe("treeNode");
    expect(document.parseResult.value.prefabs?.items[0]?.components[0]?.$type).toBe(
      "SourceZoneComponent",
    );
    expect(
      (
        document.parseResult.value.prefabs?.items[0]?.components[0] as
          | { regrowAmount?: number; regrowDelay?: number }
          | undefined
      )?.regrowAmount,
    ).toBe(1);
    expect(
      (
        document.parseResult.value.prefabs?.items[0]?.components[0] as
          | { regrowAmount?: number; regrowDelay?: number }
          | undefined
      )?.regrowDelay,
    ).toBe(3.5);
    expect(document.parseResult.value.root.children[1]?.spawns?.length).toBe(2);
  });

  test("parse 3d entity access in vec3 and scalar positions", async () => {
    document = await parse(`
      entity {
        components [
          visible true;
          pos vec3(0, 1, 2);
          rotate vec3(0, 90, 0);
          scale vec3(1, 1, 1);
        ];
        children [
          {
            name child;
            systems [
              moveTo root.pos;
              let yaw root.rotate.y;
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d sound controller access in scalar and boolean positions", async () => {
    document = await parse(`
      sounds [bgm "bgm.mp3"];
      entity {
        systems [
          music soundController bgm paused volume 0.5;
          let level music.volume;
          if !music.paused {
            setVolume music.time();
          };
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d entity state declarations and state refs", async () => {
    document = await parse(`
      entity {
        state [
          scalar score 0;
          boolean collected false;
          string label "tap";
        ];
        events [
          tap touchStart {
            if !state.collected {
              set state.collected true;
              set state.score (state.score + 1);
            };
          };
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d cross-entity state refs", async () => {
    document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
          components [
            model orb;
          ];
        };{
          name indicator;
          components [
            model orb;
            visible token.state.placed;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d cross-entity state assignment", async () => {
    document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          state [
            boolean placed false;
          ];
          components [
            model orb;
          ];
        };{
          name panel;
          systems [
            set token.state.placed true;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d collectFor and receiveFrom helper statements", async () => {
    document = await parse(`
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

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d completeBuild helper statement", async () => {
    document = await parse(`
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

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d unlockOnComplete helper statement", async () => {
    document = await parse(`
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

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d revealOnComplete helper statement", async () => {
    document = await parse(`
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

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d time builtin in visibility and update flow", async () => {
    document = await parse(`
      entity {
        children [{
          name reveal;
          components [
            visible time > 1;
            pos vec3(0, 0, 0);
          ];
          events [
            tick update {
              if time > 2.5 {
                moveBy vec3(0, 0.1, 0);
              };
            };
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d entity destroy calls", async () => {
    document = await parse(`
      entity {
        children [{
          name reward;
        };];
        systems [
          entity reward.destroy();
        ];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d overlap expressions", async () => {
    document = await parse(`
      models [orb "orb.glb", zone "zone.glb"];
      entity {
        children [{
          name runner;
          components [
            model orb;
          ];
          events [
            score update {
              if overlaps(runner, targetZone) {
                entity targetZone.destroy();
              };
            };
          ];
        };{
          name targetZone;
          components [
            model zone;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d enter and exit events", async () => {
    document = await parse(`
      models [orb "orb.glb", zone "zone.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
          ];
          events [
            entered enter targetZone {
              log "entered";
            };
            exited exit targetZone {
              log "exited";
            };
          ];
        };{
          name targetZone;
          components [
            model zone;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d drag-drop helper components", async () => {
    document = await parse(`
      models [orb "orb.glb", zone "zone.glb"];
      entity {
        children [{
          name token;
          components [
            draggable;
            model orb;
          ];
        };{
          name slot;
          components [
            goalZone;
            model zone;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });

  test("parse 3d drag lifecycle with pointer access", async () => {
    document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          components [
            model orb;
            pos vec3(0, 0, 0);
          ];
          events [
            pick dragStart {
              log "pick";
            };
            follow dragMove {
              moveTo pointer;
            };
            drop dragEnd {
              if pointer.x > 1 {
                moveBy vec3(0, 0.1, 0);
              };
            };
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document)).toBeUndefined();
  });
});
