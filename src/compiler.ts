import T from "typebox";

import {
  getEntityBindingKey,
  getEventBindingKey,
  buildBindingAccessExpression,
} from "./binding-ref";
import { Schema } from "./schema";
import { validateInput, type CompileFailure } from "./validate-input";

type CompiledInput = T.Static<typeof Schema>;
type RootConfig = CompiledInput["root"];
type Entities = CompiledInput["entities"];
type Components = NonNullable<Entities>[number]["components"];
type Systems = CompiledInput["systems"];
type Sprites = CompiledInput["sprites"];
type Events = CompiledInput["events"];
type Callbacks = NonNullable<Events>[number]["callbacks"];
type System = NonNullable<Systems>[number];
type SystemArg = Extract<System, { type: "debug-log" }>["args"][number];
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
const getSpriteBindingKey = (id: string) => `sprite:${id}`;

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
export type CompileResult = T.Static<typeof Right> | CompileFailure;
export type PublicCompileOptions = Pick<CompileOptions, "htmlTemplate">;

export const compile = async (
  source: unknown,
  options: CompileOptions = {},
): Promise<CompileResult> => {
  const result = validateInput(source);

  if ("errors" in result) {
    return result;
  }

  const rootSource = buildRoot(result.root);
  const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
  const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
  const bindings: Bindings = new Map();
  bindings.set(ROOT_BINDING, "k");
  const rootBinding = bindings.get(ROOT_BINDING)!;
  const spritesSrc = buildSprites(result.sprites, bindings);
  const entitiesSrc = buildEntities(result.entities, bindings);
  const systemsSrc = buildSystems(result.systems, bindings, rootBinding);
  const eventsSrc = buildEvents(result.events, bindings, rootBinding);

  return {
    html: await bundleJsToHtml({
      htmlTemplate,
      jsSource: [
        rootSource,
        spritesSrc,
        entitiesSrc,
        systemsSrc,
        eventsSrc,
      ].join("\n"),
    }),
  };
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
  const rootConfig = JSON.stringify(
    root && Object.keys(root).length > 0
      ? { ...root, global: false }
      : { global: false },
  );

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
      bindings.set(getEntityBindingKey(e.id), binding);
      const events = buildEvents(e.events, bindings, binding);
      return `const ${binding} = ${bindings.get("root")}.add([${buildComponents(
        e.components,
        bindings,
      )}]);\n
      ${events}
      `;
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
        case "anchor":
          return `${root}.anchor(${JSON.stringify(c.anchor)})`;
        case "pos":
          return `${root}.pos(${c.x}, ${c.y})`;
        case "sprite":
          return `${root}.sprite(${JSON.stringify(bindings.get(getSpriteBindingKey(c.spriteId)))})`;
      }
    })
    .join(",");
};

const buildSprites = (sprites: Sprites, bindings: Bindings): string => {
  const root = bindings.get(ROOT_BINDING);
  return (sprites ?? [])
    .map((sprite) => {
      bindings.set(getSpriteBindingKey(sprite.id), sprite.name);
      return `${root}.loadSprite(${JSON.stringify(sprite.name)}, ${JSON.stringify(sprite.src)});`;
    })
    .join("\n");
};

const buildSystems = (
  systems: Systems,
  bindings: Bindings,
  parentBinding: string,
) => {
  return (systems || [])
    .map((s) => buildSystem(s, bindings, parentBinding))
    .join(";");
};

const buildSystem = (
  system: System,
  bindings: Bindings,
  _parentBinding: string,
) => {
  const rootBinding = bindings.get(ROOT_BINDING)!;

  switch (system.type) {
    case "debug-log":
      return `${rootBinding}.debug.log(${system.args.map((arg) => buildSystemArg(arg, bindings)).join(",")})`;
    case "kaboom":
      return `${rootBinding}.addKaboom(${buildSystemArg(system.args[0], bindings)})`;
    case "destroy":
      return buildSystemArg(system.args, bindings);
  }
};

const buildSystemArg = (arg: SystemArg, bindings: Bindings) => {
  switch (typeof arg) {
    case "string":
    case "number":
    case "boolean":
      return JSON.stringify(arg);
    case "object":
      if (arg && arg.type === "binding-ref") {
        const binding =
          "entityId" in arg
            ? bindings.get(getEntityBindingKey(arg.entityId))
            : bindings.get(getEventBindingKey(arg.eventId));

        if (!binding) {
          throw new Error("Unknown binding reference");
        }

        return buildBindingAccessExpression(binding, arg.path);
      }
  }

  throw new Error("Unsupported system argument");
};
function buildEvents(
  events: Events,
  bindings: Bindings,
  parentBinding: string,
) {
  for (const event of events ?? []) {
    bindings.set(getEventBindingKey(event.id), `event${event.id}`);
  }

  return events
    ?.map((e) => {
      const binding = bindings.get(getEventBindingKey(e.id));
      switch (e.type) {
        case "onKeyPress":
          return `const ${binding} = ${parentBinding}.onKeyPress(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks, bindings, parentBinding)}
        })`;
        case "onUpdate":
          return `const ${binding} = ${parentBinding}.onUpdate(() => {
            ${buildCallbacks(e.callbacks, bindings, parentBinding)}
        })`;
      }
    })
    .join(";\n");
}

function buildCallbacks(
  callbacks: Callbacks,
  bindings: Bindings,
  parentBinding: string,
) {
  return callbacks
    .map((c) => {
      switch (c.type) {
        case "debug-log":
        case "kaboom":
        case "destroy":
          return buildSystem(c, bindings, parentBinding);
        case "binding-ref":
          return buildSystemArg(c, bindings);
      }
    })
    .join(";\n");
}
