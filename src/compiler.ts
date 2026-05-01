import T from "typebox";
import TBSchema, { ParseError } from "typebox/schema";

import { Schema } from "./schema";

type CompiledInput = T.Static<typeof Schema>;
type RootConfig = CompiledInput["root"];
type Entities = CompiledInput["entities"];
type Components = NonNullable<Entities>[number]["components"];
type Systems = CompiledInput["systems"];
type Bindings = Map<string, string>;

export type BundleJsToHtmlInput = {
  htmlTemplate: string;
  jsSource: string;
};

export type BuildOutputFile = {
  text: string;
};

export type BuildResult = {
  outputFiles?: BuildOutputFile[];
};

export type BundleJsToHtml = (
  input: BundleJsToHtmlInput,
) => Promise<string> | string;

export type CompileOptions = {
  bundleJsToHtml?: BundleJsToHtml;
  htmlTemplate?: string;
};

const ROOT_BINDING = "root";

export const DEFAULT_HTML_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <style>
      html,
      body {
        padding: 0;
        margin: 0;
        height: 100%;
        width: 100%;
      }
    </style>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Document</title>
  </head>
  <body></body>
</html>
`;

const Right = T.Object({
  html: T.String(),
});

const Left = T.Unsafe<ParseError>(T.Object({}));

const CompiledSchema = TBSchema.Compile(Schema);
export type CompileResult = T.Static<typeof Right> | T.Static<typeof Left>;
export type PublicCompileOptions = Pick<CompileOptions, "htmlTemplate">;

export const compile = async (
  source: unknown,
  options: CompileOptions = {},
): Promise<CompileResult> => {
  try {
    const result = CompiledSchema.Parse(source);
    const rootSource = buildRoot(result.root);
    const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
    const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
    const bindings: Bindings = new Map();
    bindings.set(ROOT_BINDING, "k");
    const entitiesSrc = buildEntities(result.entities, bindings);
    const systemsSrc = buildSystems(result.systems, bindings);

    return {
      html: await bundleJsToHtml({
        htmlTemplate,
        jsSource: [rootSource, entitiesSrc, systemsSrc].join("\n"),
      }),
    };
  } catch (e) {
    if (e instanceof ParseError) {
      return e;
    }

    throw e;
  }
};

export const inlineJsIntoHtml = ({
  htmlTemplate,
  jsSource,
}: BundleJsToHtmlInput) => {
  return injectScriptIntoHtml(htmlTemplate, jsSource);
};

export const getBundledJs = (result: BuildResult) => {
  const js = result.outputFiles?.[0]?.text;

  if (!js) {
    throw new Error("Failed to generate bundled JavaScript");
  }

  return js;
};

export const injectScriptIntoHtml = (
  htmlTemplate: string,
  jsSource: string,
) => {
  const scriptTag = `<script type="module">${jsSource}</script>`;

  if (htmlTemplate.includes("</body>")) {
    return htmlTemplate.replace("</body>", `${scriptTag}</body>`);
  }

  return `${htmlTemplate}${scriptTag}`;
};

const buildRoot = (root: RootConfig) => {
  const rootConfig =
    root && Object.keys(root).length > 0
      ? JSON.stringify({ ...root, global: false })
      : { global: false };

  return `
import kaplay from "kaplay";

const k = kaplay(${rootConfig});
`;
};

const buildEntities = (
  entities: Entities,
  bindings: Map<string, string>,
): string => {
  return (entities || [])
    ?.map((e) => {
      const binding = e.name + e.id;
      bindings.set(e.id, binding);
      return `const ${binding} = ${bindings.get("root")}.add([${buildComponents(
        e.components,
        bindings,
      )}]);`;
    })
    .join("\n");
};

const buildComponents = (
  components: Components,
  bindings: Bindings,
): string => {
  const root = bindings.get(ROOT_BINDING);
  return (components || [])
    ?.map((c) => {
      switch (c.type) {
        case "pos":
          return `${root}.pos(${c.x}, ${c.y})`;
        case "sprite":
          return `${root}.sprite(${c.name})`;
      }
    })
    .join(",");
};

const buildSystems = (systems: Systems, bindings: Bindings) => {
  const root = bindings.get(ROOT_BINDING);
  return (systems || [])
    .map((s) => {
      switch (s.type) {
        case "debug-log":
          return `${root}.debug.log(${s.args.map((str) => "'" + str + "'").join(",")})`;
      }
    })
    .join(";");
};
