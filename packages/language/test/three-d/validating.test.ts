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

  test("reject child components referencing missing local state", async () => {
    document = await parse(`
      entity {
        state [
          scalar treeScale 1;
        ];
        children [{
          name liveTree;
          components [
            visible state.treeScale > 0.02;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Could not resolve reference
      `),
    );
  });

  test("reject animate components on entities without a model", async () => {
    document = await parse(`
      entity {
        state [
          string clip "idle";
        ];
        components [
          animate state.clip;
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Entity 'root' requires a model component for animate.
      `),
    );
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

  test("reject render statements in non-update event callbacks", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        events [
          press touchStart {
            render prefab woodBundle with [
              pos vec3(0, 1, 2);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        'render' is only supported in systems and update callbacks.
      `),
    );
  });

  test("reject dynamic visual state in rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar lift 1;
        ];
        components [
          model crate;
          pos vec3(0, state.lift, 0);
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Rendered entity/prefab templates require static position values.
      `),
    );
  });

  test("accept local state on rendered prefab templates when visuals stay static", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar stock 2;
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept update systems on rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar bob 0;
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
        systems [
          set state.bob (state.bob + 1);
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept update events on rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          scalar bob 0;
        ];
        components [
          model crate;
          pos vec3(0, 1, 0);
        ];
        events [
          tick update {
            set state.bob (state.bob + 1);
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept touchStart events on rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          boolean touched false;
        ];
        components [
          model crate;
        ];
        events [
          press touchStart {
            set state.touched true;
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept drag events on rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        state [
          boolean dragging false;
        ];
        components [
          model crate;
        ];
        events [
          pick dragStart {
            set state.dragging true;
          };
          move dragMove {
            moveTo pointer;
          };
          drop dragEnd {
            set state.dragging false;
          };
        ];
      };];
      entity {
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("accept overlap events on rendered prefab templates", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
        events [
          entered enter targetZone {
            log "tap";
          };
          exited exit targetZone {
            log "bye";
          };
        ];
      };];
      entity {
        children [{
          name targetZone;
          components [
            model crate;
          ];
        };];
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject overlap events on rendered prefab templates without models", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        events [
          entered enter targetZone {
            log "tap";
          };
        ];
      };];
      entity {
        children [{
          name targetZone;
          components [
            model crate;
          ];
        };];
        state [
          scalar carried 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              pos vec3(index, 0, 0);
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(
        `Entity 'woodBundle' requires a model component for enter/exit events.`,
      ),
    );
  });

  test("reject non-visual render overrides", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name woodBundle;
        components [
          model crate;
        ];
      };];
      entity {
        state [
          scalar carried 1;
          scalar stock 1;
        ];
        systems [
          repeat count state.carried as index {
            render prefab woodBundle with [
              draggable;
            ];
          };
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining(s`
        Render overrides currently support visual components only, not 'draggable'.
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
          droppable;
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

  test("accept explicit overlap-driven transfer logic in 3d", async () => {
    document = await parse(`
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
            while overlapping worker {
              if worker.state.carried < worker.state.capacity && state.stock > 0 {
            set state.stock (state.stock - 1);
            set worker.state.carried (worker.state.carried + 1);
          };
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

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
  });

  test("reject non-visual statements in visuals blocks", async () => {
    document = await parse(`
      models [crate "crate.glb"];
      prefabs [{
        name marker;
        components [
          model crate;
        ];
      };];
      entity {
        visuals [
          moveBy vec3(1, 0, 0);
          render prefab marker with [
            pos vec3(0, 1, 0);
          ];
        ];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual(
      expect.stringContaining("'visuals' only supports render, if, repeat, and let statements."),
    );
  });

  test("accept explicit overlap-driven deposit logic in 3d", async () => {
    document = await parse(`
      models [worker "worker.glb", crate "crate.glb"];
      entity {
        children [{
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
            while overlapping worker {
              if worker.state.carried > 0 && state.progress < state.goal {
            set state.progress (state.progress + 1);
            set worker.state.carried (worker.state.carried - 1);
          };
            };
          ];
        };{
          name worker;
          state [
            scalar carried 0;
          ];
          components [
            draggable;
            model worker;
          ];
        };];
      };
    `);

    expect(checkProgramDocument(document) || formatDiagnostics(document)).toEqual("");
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
