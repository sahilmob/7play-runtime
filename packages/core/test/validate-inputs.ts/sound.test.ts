import { validateInput } from "@/index";
import { createInput } from "@test/helpers";
import { describe, expect, it } from "vitest";

describe("core/sound", () => {
  it("rejects when sound id is missing in sound controller", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "sound-controller",
            id: "sound-controller",
            soundId: "some-missing-sound",
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/soundId",
        message: 'must reference an existing sound id "some-missing-sound"',
      },
    ]);
  });

  it("rejects when sound id is missing for play once", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "play-sound-once",
            id: "play-once",
            soundId: "some-missing-sound",
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/soundId",
        message: 'must reference an existing sound id "some-missing-sound"',
      },
    ]);
  });

  it("rejects when sound controller is missing pause sound", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "pause-sound",
            id: "pause-sound",
            controller: {
              type: "binding-ref",
              soundControllerId: "some-sound-controller-id",
            },
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/controller/soundControllerId",
        message: 'must reference an existing sound controller id "some-sound-controller-id"',
      },
    ]);
  });

  it("rejects when sound controller is missing toggle sound", () => {
    const input = createInput({
      root: {
        id: "root",
        name: "root",
        systems: [
          {
            type: "toggle-sound",
            id: "toggle-sound",
            controller: {
              type: "binding-ref",
              soundControllerId: "some-sound-controller-id",
            },
          },
        ],
      },
    });

    const result = validateInput(input);
    if (!("errors" in result)) throw Error("Expected errors in result ");
    expect(result.errors).toEqual([
      {
        instancePath: "/root/systems/0/controller/soundControllerId",
        message: 'must reference an existing sound controller id "some-sound-controller-id"',
      },
    ]);
  });
});
