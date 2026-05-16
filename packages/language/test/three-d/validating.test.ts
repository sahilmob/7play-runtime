import type { LangiumDocument } from "langium";
import { expandToString as s } from "langium/generate";
import { beforeAll, describe, expect, test } from "vitest";
import type { Program3D } from "@7play/language";
import {
  checkProgramDocument,
  createThreeDLanguageTestServices,
  formatDiagnostics,
} from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

beforeAll(async () => {
  ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
});

describe("three-d/validating", () => {
  test("reject duplicate model names", async () => {
    document = await parse(`
      models [crate "crate.glb", crate "crate-2.glb"];
      entity {
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate model name: crate
      `),
    );
  });

  test("reject child entity named root", async () => {
    document = await parse(`
      entity {
        children [
          {
            name root;
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        'root' is reserved for the implicit program root entity.
      `),
    );
  });

  test("accept valid 3d transform access", async () => {
    document = await parse(`
      entity {
        components [
          pos vec3(0, 0, 0);
          rotate vec3(0, 45, 0);
          scale vec3(1, 1, 1);
        ];
        systems [
          let axisX root.pos.x;
          let yaw root.rotate.y;
          moveTo root.scale;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept boolean visible component values", async () => {
    document = await parse(`
      entity {
        state [
          boolean collected false;
        ];
        components [
          visible !state.collected;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject invalid 3d access members", async () => {
    document = await parse(`
      entity {
        components [
          pos vec3(0, 0, 0);
        ];
        systems [
          let bad root.pos.branch;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Unknown vector axis: branch. Expected x, y, or z.
      `),
    );
  });

  test("reject duplicate 3d sound options", async () => {
    document = await parse(`
      sounds [bgm "bgm.mp3"];
      entity {
        systems [
          music soundController bgm volume 0.5 volume 0.2;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Duplicate sound option: volume
      `),
    );
  });

  test("reject invalid 3d destroy call arguments", async () => {
    document = await parse(`
      entity {
        systems [
          entity root.destroy(1);
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Expected 0 call argument(s), got 1.
      `),
    );
  });

  test("reject 3d overlaps on entities without models", async () => {
    document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name runner;
          events [
            score update {
              if overlaps(runner, targetZone) {
                log "hit";
              };
            };
          ];
        };{
          name targetZone;
          components [
            model orb;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'runner' requires a model component for overlaps().
      `),
    );
  });

  test("reject 3d drag-drop helpers on entities without models", async () => {
    document = await parse(`
      entity {
        children [{
          name token;
          components [
            draggable;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'token' requires a model component for draggable.
      `),
    );
  });

  test("reject draggable with non-boolean dragging binding in 3d", async () => {
    document = await parse(`
      models [orb "orb.glb"];
      entity {
        children [{
          name token;
          state [
            scalar dragging 0;
          ];
          components [
            draggable dragging dragging;
            model orb;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(
        "Entity 'token' uses Draggable but its dragging binding must reference a boolean state.",
      ),
    );
  });

  test("reject unnamed 3d helper-backed entities", async () => {
    document = await parse(`
      models [orb "orb.glb", zone "zone.glb"];
      entity {
        components [
          draggable;
          goalZone;
          model orb;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Helper-backed drag targets must be named entities.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Helper-backed drop targets must be named entities.
      `),
    );
  });

  test("reject grid spawns with no horizontal step", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name treeNode;
        state [
          scalar stock 1;
        ];
        components [
          sourceZone stock stock;
          model crate;
        ];
      };];
      entity {
        children [{
          name forest;
          spawns [
            spawn treeNode grid origin vec3(0, 0, 0) cols 10 rows 10 step vec3(0, 0, 0);
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("grid spawn needs a non-zero horizontal step"),
    );
  });

  test("reject redundant 3d droppable and goalZone helpers", async () => {
    document = await parse(`
      models [zone "zone.glb"];
      entity {
        children [{
          name slot;
          components [
            droppable;
            goalZone;
            model zone;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        goalZone already implies droppable semantics. Use either droppable or goalZone, not both.
      `),
    );
  });

  test("accept cross-entity state assignment in 3d", async () => {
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject sourceZone with non-scalar stock binding in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name source;
          state [
            boolean stocked false;
          ];
          components [
            sourceZone stock stocked;
            model crate;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'source' uses SourceZone but its stock binding must reference a scalar state.
      `),
    );
  });

  test("reject buildZone with invalid binding kinds in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name site;
          state [
            boolean started false;
            string finishLabel "done";
            scalar targetAmount 3;
          ];
          components [
            buildZone progress started goal finishLabel complete targetAmount;
            model crate;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'site' uses BuildZone but its progress binding must reference a scalar state.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'site' uses BuildZone but its goal binding must reference a scalar state.
      `),
    );
    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'site' uses BuildZone but its complete binding must reference a boolean state.
      `),
    );
  });

  test("accept explicit sourceZone and buildZone bindings in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject collectFor outside sourceZone in 3d", async () => {
    document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      entity {
        children [{
          name plain;
          components [
            revealable;
            model crate;
          ];
          events [
            collect enter carrier {
              collectFor carrier;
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("collectFor can only be used on entities with sourceZone."),
    );
  });

  test("reject receiveFrom outside buildZone in 3d", async () => {
    document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      entity {
        children [{
          name plain;
          components [
            revealable;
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("receiveFrom can only be used on entities with buildZone."),
    );
  });

  test("reject transfer helpers targeting non-carrier entities in 3d", async () => {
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
            collect enter worker {
              collectFor worker;
            };
          ];
        };{
          name worker;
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("transfer helper target 'worker' must use carrier."),
    );
  });

  test("reject transfer helpers with non-scalar worker bindings in 3d", async () => {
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
            boolean carried false;
            string capacity "2";
          ];
          components [
            draggable;
            carrier carried carried capacity capacity;
            model worker;
          ];
        };];
      };
    `);

    const diagnostics = checkProgramDocument(document) || formatDiagnostics(document);
    expect(diagnostics).toEqual(
      expect.stringContaining(
        "Entity 'carrier' uses Carrier but its carried binding must reference a scalar state.",
      ),
    );
    expect(diagnostics).toEqual(
      expect.stringContaining(
        "Entity 'carrier' uses Carrier but its capacity binding must reference a scalar state.",
      ),
    );
  });

  test("reject completeBuild outside buildZone in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name plain;
          components [
            revealable;
            model crate;
          ];
          systems [
            completeBuild;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("completeBuild can only be used on entities with buildZone."),
    );
  });

  test("reject unlockOnComplete outside buildZone in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name plain;
          components [
            revealable;
            model crate;
          ];
          systems [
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
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("unlockOnComplete can only be used on entities with buildZone."),
    );
  });

  test("reject unlockOnComplete with non-boolean target binding in 3d", async () => {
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
            unlockOnComplete nextSite;
          ];
        };{
          name nextSite;
          state [
            scalar unlocked 0;
          ];
          components [
            activatable unlocked unlocked;
            model crate;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(
        "Entity 'nextSite' uses Activatable but its unlocked binding must reference a boolean state.",
      ),
    );
  });

  test("reject revealOnComplete outside buildZone in 3d", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      entity {
        children [{
          name plain;
          components [
            revealable;
            model crate;
          ];
          systems [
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("revealOnComplete can only be used on entities with buildZone."),
    );
  });

  test("reject revealOnComplete on targets with visible components in 3d", async () => {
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
            revealOnComplete reward;
          ];
        };{
          name reward;
          components [
            revealable;
            model crate;
            visible true;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(
        "revealOnComplete target 'reward' must not declare its own visible component.",
      ),
    );
  });

  test("reject 3d enter and exit events on entities without models", async () => {
    document = await parse(`
      models [zone "zone.glb"];
      entity {
        children [{
          name token;
          events [
            entered enter targetZone {
              log "entered";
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'token' requires a model component for enter/exit events.
      `),
    );
  });
});
