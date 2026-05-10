import type { LangiumDocument } from "langium";
import { beforeAll, describe, it } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/sounds", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate sound loading and controller systems", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                bgm soundController theme loop volume 0.5 speed (3 / 2);
                pauseSound bgm;
                resumeSound bgm;
                toggleSound bgm;
                playSoundOnce click volume 0.25;
            ];
        };
        sounds [
            theme "./sounds/theme.mp3",
            click "./sounds/click.wav"
        ];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSound("theme", "./sounds/theme.mp3");
root.loadSound("click", "./sounds/click.wav");
const soundController_bgm = root.play("theme", { loop: true, volume: 0.5, speed: 3 / 2 });
soundController_bgm.paused = true;
soundController_bgm.paused = false;
soundController_bgm.paused = !soundController_bgm.paused;
root.play("click", { volume: 0.25 });
`,
    );
  });

  it("should generate sound options in any order", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                bgm soundController theme speed (3 / 2) volume 0.5 paused loop;
                playSoundOnce click speed 2 volume 0.25;
            ];
        };
        sounds [
            theme "./sounds/theme.mp3",
            click "./sounds/click.wav"
        ];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSound("theme", "./sounds/theme.mp3");
root.loadSound("click", "./sounds/click.wav");
const soundController_bgm = root.play("theme", { loop: true, paused: true, volume: 0.5, speed: 3 / 2 });
root.play("click", { volume: 0.25, speed: 2 });
`,
    );
  });
});
