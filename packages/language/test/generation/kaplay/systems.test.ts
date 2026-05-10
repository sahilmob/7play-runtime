import type { LangiumDocument } from "langium";
import { it, describe, beforeAll } from "vitest";
import type { Program } from "@7play/language";
import { generate } from "@/generation/index";
import { createLanguageTestServices, expectJsAstToEqual } from "@test/test-utils";

let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

describe("language/generation/systems", () => {
  beforeAll(async () => {
    ({ parse } = await createLanguageTestServices({ validation: true }));
  });

  it("should generate debug log system", async () => {
    document = await parse(`
        entity {
            name root;
            systems [log "hello";];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.debug.log("hello");
`,
    );
  });

  it("should generate root and child systems", async () => {
    document = await parse(`
        entity {
            name root;
            systems [log "hello";];
            events [jump keyPress space {
                log "jumped";
            };];
            children [{
                name childEntity;
                components [dir 10 20; anchor center;];
                events [jump keyPress space {
                log "jumped";
            };];
            }]

        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const jump = root.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
const childEntity = root.add([{ dir: root.vec2(10, 20) }, root.anchor("center")]);
const jump = childEntity.onKeyPress("space", () => {
             root.debug.log("jumped");
         });
root.debug.log("hello");
`,
    );
  });

  it("should generate literal kapoom, moveBy, moveTo, rotate, drawRect, and setVolume systems", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                kaboom 5 6;
                setVolume 0.5;
                drawRect 0 1 20 16 color "#ffffff";
            ];
            children [{
                name childEntity;
                systems [
                    moveBy 2 3;
                    moveTo 4 5;
                    rotateBy 10;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([]);
root.addKaboom(root.vec2(5, 6));
root.setVolume(0.5);
root.drawRect({ pos: root.vec2(0, 1), width: 20, height: 16, color: "#ffffff" });
childEntity.move(root.vec2(2, 3));
childEntity.pos = root.vec2(4, 5);
childEntity.angle += 10;
`,
    );
  });

  it("should generate scalar expressions inside systems", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                setVolume (1 / 2);
                drawRect 0 height (4 * 5) (20 - 4) color "#ffffff";
            ];
            children [{
                name childEntity;
                systems [
                    moveBy (1 + 2) (2 * 3);
                    rotateBy (dt * 90);
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([]);
root.setVolume(1 / 2);
root.drawRect({ pos: root.vec2(0, root.height()), width: 4 * 5, height: 20 - 4, color: "#ffffff" });
childEntity.move(root.vec2(1 + 2, 2 * 3));
childEntity.angle += root.dt() * 90;
`,
    );
  });

  it("should generate entity references inside systems", async () => {
    document = await parse(`
        entity {
            name root;
            components [
                opacity 0.5;
                pos 1 2;
                rect 30 40;
                velocity 5 6;
            ];
            systems [
                setVolume root.opacity;
                drawRect root.pos root.width root.height color "#ffffff";
            ];
            children [{
                name childEntity;
                systems [
                    moveBy root.velocity;
                    rotateBy root.pos.x;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const childEntity = root.add([]);
root.setVolume(root.opacity);
root.drawRect({ pos: root.pos, width: root.width, height: root.height, color: "#ffffff" });
childEntity.move(root.velocity);
childEntity.angle += root.pos.x;
`,
    );
  });

  it("should generate if systems with boolean expressions", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                if width > 100 {
                    setVolume 0.5;
                } else {
                    setVolume 1;
                };
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

if (root.width() > 100) {
  root.setVolume(0.5);
} else {
  root.setVolume(1);
}
`,
    );
  });

  it("should generate not/comparison boolean expressions", async () => {
    document = await parse(`
        entity {
            name root;
            components [
                rotate 0;
                pos 1 2;
            ];
            systems [
                if !(root.angle == 0) {
                    rotateBy root.pos.x;
                };
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

if (!(root.angle === 0)) {
  root.angle += root.pos.x;
}
`,
    );
  });

  it("should generate boolean and/or expressions with precedence", async () => {
    document = await parse(`
        entity {
            name root;
            components [
                rotate 0;
            ];
            systems [
                if width > 100 && !(height < 20) || root.angle == 0 {
                    setVolume 0.5;
                };
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

if (root.width() > 100 && !(root.height() < 20) || root.angle === 0) {
  root.setVolume(0.5);
}
`,
    );
  });

  it("should generate let and set for local scalar bindings", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                let counter 10;
                set local counter (local counter + 1);
                if local counter > 5 {
                    setVolume (local counter / 20);
                };
            ];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

let local_counter = 10;
local_counter = local_counter + 1;
if (local_counter > 5) {
  root.setVolume(local_counter / 20);
}
`,
    );
  });

  it("should generate entity, event, and sound-controller calls", async () => {
    document = await parse(`
        entity {
            name root;
            events [
                pulse update {
                    log "tick";
                };
            ];
            systems [
                bgm soundController theme loop;
                entity root.destroy();
                event pulse.cancel();
                entity root.nudge(vec2 1 2);
                controller bgm.seek((9 / 3));
                controller bgm.setLabel("boss", true);
            ];
        };
        sounds [
            theme "theme.mp3"
        ];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSound("theme", "theme.mp3");
const pulse = root.onUpdate(() => {
  root.debug.log("tick");
});
const soundController_bgm = root.play("theme", { loop: true });
root.destroy();
pulse.cancel();
root.nudge(root.vec2(1, 2));
soundController_bgm.seek(9 / 3);
soundController_bgm.setLabel("boss", true);
`,
    );
  });

  it("should declare child bindings, child events, and child controllers before parent systems that use them", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                entity child.destroy();
                event pulse.cancel();
                controller bgm.seek(1);
            ];
            children [{
                name child;
                events [
                    pulse update {
                        log "tick";
                    };
                ];
                systems [
                    bgm soundController theme loop;
                ];
            };];
        };
        sounds [
            theme "theme.mp3"
        ];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSound("theme", "theme.mp3");
const child = root.add([]);
const pulse = child.onUpdate(() => {
  root.debug.log("tick");
});
const soundController_bgm = root.play("theme", { loop: true });
child.destroy();
pulse.cancel();
soundController_bgm.seek(1);
`,
    );
  });

  it("should generate controller expressions, controller setters, drawText, and detune", async () => {
    document = await parse(`
        entity {
            name root;
            systems [
                music soundController theme loop paused volume 1 speed 1;
                set controller music.paused !controller music.paused;
                set controller music.volume (controller music.volume + 0.1);
                playSoundOnce click detune -100;
                drawText concat [
                    if controller music.paused "Paused" "Playing",
                    " ",
                    fixed (controller music.time()) 2,
                    "\n[space] play/pause"
                ] 10 20 size 18;
            ];
        };
        sounds [
            theme "theme.mp3",
            click "click.wav"
        ];
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

root.loadSound("theme", "theme.mp3");
root.loadSound("click", "click.wav");
const soundController_music = root.play("theme", { loop: true, paused: true, volume: 1, speed: 1 });
soundController_music.paused = !(soundController_music.paused);
soundController_music.volume = soundController_music.volume + 0.1;
root.play("click", { detune: -100 });
root.drawText({ text: ((soundController_music.paused) ? "Paused" : "Playing") + " " + soundController_music.time().toFixed(2) + "\\n\\\\[space\\\\] play/pause", pos: root.vec2(10, 20), size: 18 });
`,
    );
  });

  it("should generate spin as onUpdate rotate behavior", async () => {
    document = await parse(`
        entity {
            name root;
            children [{
                name spinner;
                systems [
                    spin 90;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const spinner = root.add([]);
spinner.onUpdate(() => {
  spinner.angle += 90 * root.dt()
});
`,
    );
  });

  it("should generate constantVelocity as onUpdate move behavior", async () => {
    document = await parse(`
        entity {
            name root;
            children [{
                name mover;
                systems [
                    constantVelocity 3 4;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const mover = root.add([]);
mover.onUpdate(() => {
  mover.move(root.vec2(3, 4))
});
`,
    );
  });

  it("should generate arrowKeysMovement as onUpdate direction logic", async () => {
    document = await parse(`
        entity {
            name root;
            children [{
                name player;
                systems [
                    arrowKeysMovement 200;
                ];
            };];
        };
    `);
    const result = generate(document.parseResult.value, "", "");
    expectJsAstToEqual(
      result,
      `
import kaplay from "kaplay";

const root = kaplay({"global":false});

const player = root.add([]);
player.onUpdate(() => {
  const local_direction = root.vec2(0, 0)
  if (root.isKeyDown("left")) { local_direction.x = -1 }
  if (root.isKeyDown("right")) { local_direction.x = 1 }
  if (root.isKeyDown("up")) { local_direction.y = -1 }
  if (root.isKeyDown("down")) { local_direction.y = 1 }
  if (!local_direction.isZero()) {
    player.move(local_direction.unit().scale(200))
  }
});
`,
    );
  });
});
