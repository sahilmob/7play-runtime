import type { LangiumDocument } from "langium";
import { beforeAll, describe, expect, it } from "vitest";
import type { Program3D } from "@7play/language";
import { generate } from "@/generation/index";
import { createThreeDLanguageTestServices } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program3D>>;
let document: LangiumDocument<Program3D> | undefined;

describe("language/generation/playcanvas/events", () => {
  beforeAll(async () => {
    ({ parse } = await createThreeDLanguageTestServices({ validation: true }));
  });

  it("should generate update and touch handlers with shared control flow", async () => {
    document = await parse(`
      entity {
        components [
          pos vec3(0, 0, 0);
          rotate vec3(0, 0, 0);
        ];
        events [
          tick update {
            let yaw root.rotate.y;
            if local yaw > 0 {
              rotateBy vec3(0, 1, 0);
            };
          };
          tap touchStart {
            log "tap";
            moveTo root.pos;
          };
        ];
        systems [
          music soundController bgm paused speed 1.2;
          toggleSound music;
        ];
        children [{
          name orb;
          state [
            boolean collected false;
            scalar taps 0;
          ];
          components [
            pos vec3(0, 0, 0);
            rotate vec3(0, 0, 0);
          ];
          events [
            collect touchStart {
              if !state.collected {
                set state.collected true;
                set state.taps (state.taps + 1);
                log "collect";
              };
            };
          ];
        };];
      };
      sounds [bgm "./bgm.mp3"];
    `);

    const result = generate(document.parseResult.value, "", "", {
      backend: "playcanvas",
    });

    expect(result).toContain('app.on("update", () => {');
    expect(result).toContain("let local_yaw = root.getLocalEulerAngles().y");
    expect(result).toContain("if (local_yaw > 0)");
    expect(result).toContain(
      "root.setLocalEulerAngles(__addVec3(root.getLocalEulerAngles(), new pc.Vec3(0, 1, 0)))",
    );
    expect(result).toContain(
      'const soundController_music = __createSoundController("bgm", { paused: true, speed: 1.2 })',
    );
    expect(result).toContain("soundController_music.paused = !soundController_music.paused");
    expect(result).toContain('canvas.addEventListener("pointerdown", (__event) => {');
    expect(result).toContain('console.log("tap")');
    expect(result).toContain("root.setLocalPosition(root.getLocalPosition().clone())");
    expect(result).toContain("const orb_state = {};");
    expect(result).toContain("orb_state.collected = false;");
    expect(result).toContain("orb_state.taps = 0;");
    expect(result).toContain("if (!__eventRaycastHitsEntity(__event, orb))");
    expect(result).toContain("if (!(orb_state.collected))");
    expect(result).toContain("orb_state.collected = true");
    expect(result).toContain("orb_state.taps = orb_state.taps + 1");
    expect(result).toContain('console.log("collect")');
  });
});
