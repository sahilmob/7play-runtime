import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, it } from "vitest";
import type { Program3D } from "@7play/language";
import { generate } from "@/generation/index";
import { createThreeDLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

describe("language/generation/playcanvas/index", () => {
  beforeAll(async () => {
    ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
  });

  it("should generate a minimal playcanvas 3d program", async () => {
    document = await parse(`
      config {
        background "black";
      };
      models [crate "./crate.glb"];
      sounds [bgm "./bgm.mp3"];
      entity {
        components [
          model crate;
          pos vec3(1, 2, 3);
          rotate vec3(0, 90, 0);
          scale vec3(1, 1, 1);
        ];
        systems [
          music soundController bgm loop volume 0.5;
          moveBy vec3(0, 0, 1);
          rotateBy vec3(0, 5, 0);
          playSoundOnce bgm volume 1;
        ];
      };
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "playcanvas",
    });

    expect(result).toContain("const app = new pc.Application(canvas);");
    expect(result).toContain(
      '__modelAssets["crate"] = await __loadContainerAsset(app, "crate", "./crate.glb");',
    );
    expect(result).toContain("const __soundAssets = {};");
    expect(result).toContain(
      '__soundAssets["bgm"] = await __loadSoundAsset(app, "bgm", "./bgm.mp3");',
    );
    expect(result).toContain('entity.addComponent("sound", {');
    expect(result).toContain('const slot = entity.sound.addSlot("main", {');
    expect(result).toContain("app.systems.sound.volume = 1;");
    expect(result).toContain(
      'const soundController_music = __createSoundController("bgm", { loop: true, volume: 0.5 })',
    );
    expect(result).toContain("root.setLocalPosition(new pc.Vec3(1, 2, 3))");
    expect(result).toContain("root.setLocalEulerAngles(new pc.Vec3(0, 90, 0))");
    expect(result).toContain("root.setLocalScale(new pc.Vec3(1, 1, 1))");
    expect(result).toContain(
      "root.setLocalPosition(__addVec3(root.getLocalPosition(), new pc.Vec3(0, 0, 1)))",
    );
    expect(result).toContain(
      "root.setLocalEulerAngles(__addVec3(root.getLocalEulerAngles(), new pc.Vec3(0, 5, 0)))",
    );
    expect(result).toContain('__createSoundController("bgm", { volume: 1 })');
    expect(result).toContain(
      '__instance = __modelAssets["crate"]?.resource.instantiateRenderEntity()',
    );
  });

  it("should generate shared time builtin support", async () => {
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

    const result = generate(document.parseResult.value, "", "", {
      backend: "playcanvas",
    });

    expect(result).toContain("let __time = 0;");
    expect(result).toContain("__time += dt;");
    expect(result).toContain("reveal.enabled = __time > 1");
    expect(result).toContain("if (__time > 2.5)");
  });

  it("should generate entity destroy calls", async () => {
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

    const result = generate(document.parseResult.value, "", "", {
      backend: "playcanvas",
    });

    expect(result).toContain("reward.destroy()");
  });

  it("should generate overlap checks for named 3d entities", async () => {
    document = await parse(`
      models [orb "./orb.glb", zone "./zone.glb"];
      entity {
        children [{
          name runner;
          state [
            boolean scored false;
          ];
          components [
            model orb;
          ];
          events [
            score update {
              if !state.scored && overlaps(runner, targetZone) {
                set state.scored true;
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

    const result = generate(document.parseResult.value, "", "", {
      backend: "playcanvas",
    });

    expect(result).toContain("const __collectRenderMeshInstances = (entity) => {");
    expect(result).toContain("const __entitiesOverlap = (left, right) => {");
    expect(result).toContain("__entitiesOverlap(runner, targetZone)");
    expect(result).toContain("targetZone.destroy()");
  });
});
