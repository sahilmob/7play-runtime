import { build } from "esbuild";

import type { BundleJsToHtml } from "./compiler";

export const bundleJsToHtmlWithEsbuild: BundleJsToHtml = async ({
  htmlTemplate,
  jsSource,
}) => {
  const result = await build({
    stdin: {
      contents: jsSource,
      sourcefile: "entry.ts",
      loader: "ts",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: "browser",
    format: "esm",
    minify: true,
    treeShaking: true,
  });

  const js = result.outputFiles?.[0]?.text;

  if (!js) {
    throw new Error("Failed to generate bundled JavaScript");
  }

  const scriptTag = `<script type="module">${js}</script>`;

  if (htmlTemplate.includes("</body>")) {
    return htmlTemplate.replace("</body>", `${scriptTag}</body>`);
  }

  return `${htmlTemplate}${scriptTag}`;
};
