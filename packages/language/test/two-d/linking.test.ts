import type { LangiumDocument } from "langium";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import {
  isBuiltinScalar,
  isCallSystem,
  isDrawRectSystem,
  isEntityCallTarget,
  isEventCallTarget,
  isGenericRefExpr,
  isPauseSoundSystem,
  isPlaySoundOnceSystem,
  isSoundControllerCallTarget,
  isSoundControllerSystem,
  isSpriteComponent,
  type Program,
} from "@7play/language";
import {
  checkProgramDocument,
  clearLanguageDocuments,
  createLanguageTestServices,
  type LanguageServices,
} from "@test/test-utils";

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
            return isSpriteComponent(component) ? component.spriteRef.ref?.name : undefined;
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
          isSoundControllerSystem(systems[0]) ? systems[0].sound.$refText : undefined,
          isPauseSoundSystem(systems[1]) ? systems[1].controller.ref?.name : undefined,
          isPlaySoundOnceSystem(systems[2]) ? systems[2].sound.$refText : undefined,
        ].join("\n"),
    ).toBe(["theme", "bgm", "click"].join("\n"));
  });

  test("links builtin scalar references", async () => {
    document = await parse(`
      entity {
        systems [
          setVolume (width / 2);
          drawRect vec2(0, 0) width height;
          rotateBy (dt * 10);
        ];
      };
    `);

    const systems = document.parseResult.value.root.systems;
    expect(
      checkProgramDocument(document) ||
        [
          "value" in systems[0] &&
          typeof systems[0].value === "object" &&
          systems[0].value &&
          "left" in systems[0].value
            ? isGenericRefExpr(systems[0].value.left)
              ? getReferenceTargetName(systems[0].value.left.target.ref)
              : undefined
            : undefined,
          isDrawRectSystem(systems[1])
            ? isGenericRefExpr(systems[1].width)
              ? getReferenceTargetName(systems[1].width.target.ref)
              : undefined
            : undefined,
          isDrawRectSystem(systems[1])
            ? isGenericRefExpr(systems[1].height)
              ? getReferenceTargetName(systems[1].height.target.ref)
              : undefined
            : undefined,
          "by" in systems[2] &&
          typeof systems[2].by === "object" &&
          systems[2].by &&
          "left" in systems[2].by
            ? isGenericRefExpr(systems[2].by.left)
              ? getReferenceTargetName(systems[2].by.left.target.ref)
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
          isCallSystem(systems[1]) && isEntityCallTarget(systems[1].target)
            ? systems[1].target.entity.$refText
            : undefined,
          isCallSystem(systems[2]) && isEventCallTarget(systems[2].target)
            ? systems[2].target.event.ref?.name
            : undefined,
          isCallSystem(systems[3]) && isSoundControllerCallTarget(systems[3].target)
            ? systems[3].target.controller.$refText
            : undefined,
        ].join("\n"),
    ).toBe(["root", "pulse", "bgm"].join("\n"));
  });
});

function getReferenceTargetName(target: unknown): string | undefined {
  if (!target) {
    return undefined;
  }
  if (isBuiltinScalar(target)) {
    return target.name;
  }
  if (typeof target === "object" && target && "name" in target && typeof target.name === "string") {
    return target.name;
  }
  return undefined;
}
