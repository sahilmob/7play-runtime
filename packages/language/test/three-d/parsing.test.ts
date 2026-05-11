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
          pos vec3(0, 1, 2);
          rotate vec3(0, 90, 0);
          scale vec3(1, 1, 1);
        ];
        systems [
          moveBy vec3(0, 0, 1);
          rotateBy vec3(0, 45, 0);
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
          Pos3DComponent
          Rotate3DComponent
          Scale3DComponent
      Systems:
        MoveBy3DSystem
          RotateBy3DSystem
      Events:
        TouchStart3DEvent
      Models:
        crate
    `);
  });
});
