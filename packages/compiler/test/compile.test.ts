import { describe, expect, it } from "vitest";

import { compile, DEFAULT_HTML_TEMPLATE, getBundledJs, injectScriptIntoHtml } from "@/index";

describe("compiler/compile", () => {
  it("compiles TS frontend source into html", async () => {
    const result = await compile(
      `
        const root = {
          children: {
            player: {
              components: {
                model: { model: "worker" },
                pos: { pos: vec3(0, 0, 0) },
              },
              systems: {
                tick(self, world) {
                  moveBy(vec3(1, 0, 0));
                },
              },
            },
          },
        };

        const models = {
          worker: "./worker.glb",
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`createCoreRuntime`);
    expect(result.code).toContain(`addComponent(world, LinearMotion, player);`);
    expect(result.code).toContain(`LinearMotion.x[player] = 1;`);
    expect(result.html).toContain(`<script type="module">`);
    expect(result.html).toContain(`const __runtime = createCoreRuntime`);
  }, 15000);

  it("uses a custom bundleJsToHtml hook when provided", async () => {
    const result = await compile(`const root = {};`, {
      backend: "threejs",
      bundleJsToHtml({ htmlTemplate, jsSource }) {
        return `${htmlTemplate}\n<!-- bundled -->\n${jsSource}`;
      },
    });

    expect(result.diagnostics).toHaveLength(0);
    expect(result.html).toContain(`<!-- bundled -->`);
    expect(result.html).toContain(`const __runtime = createCoreRuntime`);
  }, 15000);

  it("injects module scripts into the default html template", () => {
    const html = injectScriptIntoHtml(DEFAULT_HTML_TEMPLATE, `console.log("hello");`);
    expect(html).toContain(`<script type="module">console.log("hello");</script>`);
    expect(html).toContain(`</body>`);
  });

  it("reads browser-style esbuild output from contents bytes", () => {
    const js = getBundledJs({
      outputFiles: [
        {
          contents: new TextEncoder().encode(`console.log("browser bundle");`),
        },
      ],
    });

    expect(js).toBe(`console.log("browser bundle");`);
  });

  it("allows an empty bundled output", () => {
    const js = getBundledJs({
      outputFiles: [
        {
          text: "",
        },
      ],
    });

    expect(js).toBe("");
  });
});
