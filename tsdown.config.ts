import { defineConfig } from "tsdown";

export default defineConfig({
  dts: true,
  exports: true,
  // deps: {
  //   neverBundle: ['vite', 'rolldown', 'vite-plugin-singlefile'],
  // },
});
