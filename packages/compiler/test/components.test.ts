import { beforeEach, describe, expect, test } from "vitest";

import { buildBindings } from ".";
import { stringify } from "@/lib/helper";
import { buildComponents } from "@/components";

describe("compiler/components", () => {
  let bindings = buildBindings();

  beforeEach(() => {
    bindings = buildBindings();
  });

  test("should compile anchor", () => {
    const result = buildComponents(
      [
        {
          type: "anchor",
          anchor: "center",
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.anchor("center")`);
  });

  test("should compile dir", () => {
    const result = buildComponents(
      [
        {
          type: "dir",
          dir: {
            x: 2,
            y: 3,
          },
        },
      ],
      bindings,
    );

    expect(result).toEqual(`{ dir: k.vec2(2, 3) }`);
  });

  test("should compile pos", () => {
    // TODO: Test buildExpression and its nested function calls
    const result = buildComponents(
      [
        {
          type: "pos",
          pos: {
            x: 2,
            y: 3,
          },
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.pos(k.vec2(2, 3))`);
  });

  test("should compile rotate", () => {
    const result = buildComponents(
      [
        {
          type: "rotate",
          angle: 10,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.rotate(10)`);
  });

  test("should compile scale", () => {
    const result = buildComponents(
      [
        {
          type: "scale",
          scale: 10,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.scale(10)`);
  });
  test("should compile scale vec2", () => {
    const result = buildComponents(
      [
        {
          type: "scale",
          scale: {
            x: 10,
            y: 20,
          },
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.scale(10, 20)`);
  });

  test("should compile speed", () => {
    const result = buildComponents(
      [
        {
          type: "speed",
          speed: 10,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`{ speed: 10 }`);
  });

  test("should compile sprite", () => {
    const spriteId = "123456778675";
    const bindings = buildBindings([
      {
        id: spriteId,
        name: "test",
        src: "/test/path",
      },
    ]);
    const result = buildComponents(
      [
        {
          type: "sprite",
          spriteId,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.sprite(${stringify(spriteId)})`);
  });

  test("should compile velocity", () => {
    const result = buildComponents(
      [
        {
          type: "velocity",
          velocity: {
            x: 2,
            y: 3,
          },
        },
      ],
      bindings,
    );

    expect(result).toEqual(`{ velocity: k.vec2(2, 3) }`);
  });

  test("should compile hex-color", () => {
    const result = buildComponents(
      [
        {
          type: "hex-color",
          hex: "#ffffff",
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.color("#ffffff")`);
  });

  test("should compile rgb-color", () => {
    const result = buildComponents(
      [
        {
          type: "rgb-color",
          r: 100,
          g: 255,
          b: 125,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.color(100, 255, 125)`);
  });

  test("should compile opacity", () => {
    const result = buildComponents(
      [
        {
          type: "opacity",
          opacity: 0.5,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.opacity(0.5)`);
  });

  test("should compile outline", () => {
    const result = buildComponents(
      [
        {
          type: "outline",
          width: 2,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.outline(2)`);
  });

  test("should compile outline with color", () => {
    const result = buildComponents(
      [
        {
          type: "outline",
          width: 2,
          color: "#ffffff",
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.outline(2, "#ffffff")`);
  });

  test("should compile outline with color", () => {
    const result = buildComponents(
      [
        {
          type: "outline",
          width: 2,
          color: "#ffffff",
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.outline(2, "#ffffff")`);
  });

  test("should compile outline with color and opacity", () => {
    const result = buildComponents(
      [
        {
          type: "outline",
          width: 2,
          color: "#ffffff",
          opacity: 0.5,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.outline(2, "#ffffff", 0.5)`);
  });

  test("should compile outline without color and with opacity", () => {
    const result = buildComponents(
      [
        {
          type: "outline",
          width: 2,
          opacity: 0.5,
        },
      ],
      bindings,
    );

    // TODO: This is wrong; opacity with be passed as a value to color
    expect(result).toEqual(`k.outline(2, 0.5)`);
  });

  test("should compile polygon", () => {
    const vertices = [
      {
        x: 10,
        y: 20,
      },
      { x: 15, y: 25 },
      { x: 20, y: 30 },
      { x: 25, y: 35 },
    ];
    const result = buildComponents(
      [
        {
          type: "polygon",
          vertices,
        },
      ],
      bindings,
    );

    // TODO: This is wrong; opacity with be passed as a value to color
    expect(result).toEqual(
      `k.polygon([${vertices.map((v) => `k.vec2(${v.x}, ${v.y})`).join(", ")}])`,
    );
  });

  test("should compile circle", () => {
    const result = buildComponents(
      [
        {
          type: "circle",
          radius: 2,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.circle(2)`);
  });

  test("should compile rectangle", () => {
    const result = buildComponents(
      [
        {
          type: "rect",
          height: 10,
          width: 12,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.rect(12, 10)`);
  });

  test("should compile text", () => {
    const result = buildComponents(
      [
        {
          type: "text",
          content: "hello world",
          size: 10,
          width: 12,
          font: "roboto",
        },
      ],
      bindings,
    );

    expect(result)
      .contain(`k.text("hello world"`)
      .contain(`size: 10`)
      .contain("width: 12")
      .contain(`font: "roboto"`);
  });

  test("should join components by ,", () => {
    const result = buildComponents(
      [
        {
          type: "rect",
          height: 10,
          width: 12,
        },
        {
          type: "circle",
          radius: 2,
        },
      ],
      bindings,
    );

    expect(result).toEqual(`k.rect(12, 10), k.circle(2)`);
  });
});
