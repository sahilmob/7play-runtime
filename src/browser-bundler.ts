import type { BundleJsToHtml } from "./compiler";

type BrowserEsbuild = {
  build(options: {
    bundle: boolean;
    format: "esm";
    minify: boolean;
    platform: "browser";
    treeShaking: boolean;
    write: false;
    stdin: {
      contents: string;
      loader: "ts";
      resolveDir: string;
      sourcefile: string;
    };
  }): Promise<{
    outputFiles?: Array<{
      text: string;
    }>;
  }>;
};

export const createBrowserBundleJsToHtml = (
  esbuild: BrowserEsbuild,
): BundleJsToHtml => {
  return async ({ htmlTemplate, jsSource }) => {
    const result = await esbuild.build({
      stdin: {
        contents: jsSource,
        sourcefile: "entry.ts",
        loader: "ts",
        resolveDir: "/",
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
};
