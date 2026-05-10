import type { LangiumDocument } from "langium";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { isBuiltinScalarRefExpr, type Program } from "@7play/language";
import {
  checkProgramDocument,
  clearLanguageDocuments,
  createLanguageTestServices,
  type LanguageServices,
} from "./test-utils";

let services: LanguageServices;
let parse: (input: string) => Promise<LangiumDocument<Program>>;
let document: LangiumDocument<Program> | undefined;

beforeAll(async () => {
  ({ services, parse } = await createLanguageTestServices({
    validation: true,
  }));
});

afterEach(async () => {
  await clearLanguageDocuments(services, document);
});

describe("Linking tests", () => {
  test("links sprite component references", async () => {
    document = await parse(`
      entity {
        components [sprite hero;];
      };
      sprites [hero "hero.png"];
    `);

    expect(
      checkProgramDocument(document) ||
        document.parseResult.value.root.components
          .map((component) => {
            return "spriteRef" in component ? component.spriteRef.ref?.name : undefined;
          })
          .join("\n"),
    ).toBe("hero");
  });

  test("links sound and sound-controller references", async () => {
    document = await parse(`
      entity {
        systems [
          bgm soundController theme loop;
          pauseSound bgm;
          playSoundOnce click volume 0.5;
        ];
      };
      sounds [
        theme "theme.mp3",
        click "click.wav"
      ];
    `);

    const systems = document.parseResult.value.root.systems;
    expect(
      checkProgramDocument(document) ||
        [
          "sound" in systems[0] ? systems[0].sound.$refText : undefined,
          "controller" in systems[1] ? systems[1].controller.ref?.name : undefined,
          "sound" in systems[2] ? systems[2].sound.$refText : undefined,
        ].join("\n"),
    ).toBe(["theme", "bgm", "click"].join("\n"));
  });

  test("links builtin scalar references", async () => {
    document = await parse(`
      entity {
        systems [
          setVolume (width / 2);
          drawRect 0 0 width height;
          rotateBy (dt * 10);
        ];
      };
    `);

    const systems = document.parseResult.value.root.systems;
    expect(
      checkProgramDocument(document) ||
        [
          "value" in systems[0] && "left" in systems[0].value
            ? isBuiltinScalarRefExpr(systems[0].value.left)
              ? systems[0].value.left.builtin.ref?.name
              : undefined
            : undefined,
          "width" in systems[1]
            ? isBuiltinScalarRefExpr(systems[1].width)
              ? systems[1].width.builtin.ref?.name
              : undefined
            : undefined,
          "height" in systems[1]
            ? isBuiltinScalarRefExpr(systems[1].height)
              ? systems[1].height.builtin.ref?.name
              : undefined
            : undefined,
          "by" in systems[2] && "left" in systems[2].by
            ? isBuiltinScalarRefExpr(systems[2].by.left)
              ? systems[2].by.left.builtin.ref?.name
              : undefined
            : undefined,
        ].join("\n"),
    ).toBe(["width", "width", "height", "dt"].join("\n"));
  });

  test("links call targets for entities, events, and sound controllers", async () => {
    document = await parse(`
      entity {
        events [
          pulse update {
            log "tick";
          };
        ];
        systems [
          bgm soundController theme loop;
          entity root.destroy();
          event pulse.cancel();
          controller bgm.seek(1);
        ];
      };
      sounds [
        theme "theme.mp3"
      ];
    `);

    const systems = document.parseResult.value.root.systems;
    expect(
      checkProgramDocument(document) ||
        [
          "target" in systems[1] && "entity" in systems[1].target
            ? systems[1].target.entity.$refText
            : undefined,
          "target" in systems[2] && "event" in systems[2].target
            ? systems[2].target.event.ref?.name
            : undefined,
          "target" in systems[3] && "controller" in systems[3].target
            ? systems[3].target.controller.ref?.name
            : undefined,
        ].join("\n"),
    ).toBe(["root", "pulse", "bgm"].join("\n"));
  });
});
