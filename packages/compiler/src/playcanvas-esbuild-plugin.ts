import type { Plugin } from "esbuild";

const PLAYCANVAS_MODULE_ID = "playcanvas";
const PLAYCANVAS_MODULE_NAMESPACE = "virtual-playcanvas";

const playcanvasShimSource = `
const pc = globalThis.pc;

if (!pc) {
  throw new Error("PlayCanvas runtime is not loaded.");
}

export default pc;
export const Application = pc.Application;
export const Asset = pc.Asset;
export const Color = pc.Color;
export const Entity = pc.Entity;
export const FILLMODE_FILL_WINDOW = pc.FILLMODE_FILL_WINDOW;
export const RESOLUTION_AUTO = pc.RESOLUTION_AUTO;
export const Ray = pc.Ray;
export const Vec3 = pc.Vec3;
`;

export const createVirtualPlayCanvasPlugin = (): Plugin => ({
  name: "virtual-playcanvas",
  setup(build) {
    build.onResolve({ filter: /^playcanvas$/ }, (args) => {
      if (args.path !== PLAYCANVAS_MODULE_ID) {
        return;
      }

      return {
        path: PLAYCANVAS_MODULE_ID,
        namespace: PLAYCANVAS_MODULE_NAMESPACE,
      };
    });

    build.onLoad({ filter: /^playcanvas$/, namespace: PLAYCANVAS_MODULE_NAMESPACE }, () => ({
      contents: playcanvasShimSource,
      loader: "js",
    }));
  },
});
