import T from "typebox";

import {
  getEventBindingKey,
  getEntityBindingKey,
  buildBindingAccessExpression,
} from "./binding-ref";
import { Schema } from "./schema";
import { visitEntityTree } from "./entity-tree";
import { validateInput, type CompileFailure } from "./validate-input";

type CompiledInput = T.Static<typeof Schema>;
type GameOptions = CompiledInput["gameOptions"];
type RootEntity = CompiledInput["root"];
type Components = RootEntity["components"];
type Component = NonNullable<Components>[number];
type Systems = RootEntity["systems"];
type Sprites = CompiledInput["sprites"];
type Events = RootEntity["events"];
type Callbacks = NonNullable<Events>[number]["callbacks"];
type System = NonNullable<Systems>[number];
type SystemArg = Extract<System, { type: "debug-log" }>["args"][number];
type MoveBy = Extract<System, { type: "move" }>["by"];
type Velocity = Extract<System, { type: "constant-velocity" }>["velocity"];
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

  const rootSource = buildRootSource(result.gameOptions);
  const htmlTemplate = options.htmlTemplate ?? DEFAULT_HTML_TEMPLATE;
  const bundleJsToHtml = options.bundleJsToHtml ?? inlineJsIntoHtml;
  const bindings: Bindings = new Map();
  bindings.set(ROOT_BINDING, "k");
  const rootBinding = bindings.get(ROOT_BINDING)!;
  const spritesSrc = buildSprites(result.sprites, bindings);
  registerEntityBindings(result.root, bindings);
  registerNestedEventBindings(result.root, bindings);
  const rootEntitySrc = buildRootEntity(result.root, bindings, rootBinding);

  return {
    html: await bundleJsToHtml({
      htmlTemplate,
      jsSource: [rootSource, spritesSrc, rootEntitySrc].join("\n"),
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

const buildRootSource = (gameOptions: GameOptions) => {
  const rootConfig = JSON.stringify(
    gameOptions && Object.keys(gameOptions).length > 0
      ? { ...gameOptions, global: false }
      : { global: false },
  );

  return `
import kaplay from "kaplay";

const k = kaplay(${rootConfig});
`;
};

const registerEntityBindings = (root: RootEntity, bindings: Bindings) => {
  visitEntityTree(root, (entity) => {
    bindings.set(getEntityBindingKey(entity.id), `${entity.name}${entity.id}`);
  });
};

const registerNestedEventBindings = (root: RootEntity, bindings: Bindings) => {
  visitEntityTree(root, (entity) => {
    for (const event of entity.events ?? []) {
      bindings.set(getEventBindingKey(event.id), `event${event.id}`);
    }
  });
};

const buildRootEntity = (
  root: RootEntity,
  bindings: Bindings,
  parentBinding: string,
) => {
  return buildEntity(root, bindings, parentBinding);
};

const buildEntity = (
  entity: RootEntity,
  bindings: Bindings,
  parentBinding: string,
): string => {
  const binding = bindings.get(getEntityBindingKey(entity.id));

  if (!binding) {
    throw new Error(`Unknown entity binding: ${entity.id}`);
  }

  const childrenSrc = (entity.children ?? [])
    .map((child) => buildEntity(child as RootEntity, bindings, binding))
    .join("\n");
  const systemsSrc = buildSystems(entity.systems, bindings, binding);
  const eventsSrc = buildEvents(entity.events, bindings, binding);

  return [
    `const ${binding} = ${parentBinding}.add([${buildComponents(entity.components, bindings)}]);`,
    childrenSrc,
    systemsSrc,
    eventsSrc,
  ]
    .filter(Boolean)
    .join("\n");
};

const buildComponents = (
  components: Components,
  bindings: Bindings,
): string => {
  const root = bindings.get(ROOT_BINDING);
  return (components || [])
    ?.map((c: Component) => {
      switch (c.type) {
        case "anchor":
          return `${root}.anchor(${JSON.stringify(c.anchor)})`;
        case "pos":
          return `${root}.pos(${c.pos.x}, ${c.pos.y})`;
        case "rotate":
          return `${root}.rotate(${c.angle})`;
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
    case "move": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.move(${buildMoveVector(system.by, bindings, rootBinding)})`;
    }
    case "rotate": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.angle = ${binding}.angle + ${system.by} * ${rootBinding}.dt()`;
    }
    case "constant-velocity": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.move(${buildMoveVector(system.velocity, bindings, rootBinding)});
      })`;
    }
    case "spin": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.angle = ${binding}.angle + ${system.speed} * ${rootBinding}.dt();
      })`;
    }
    case "arrow-keys-movement": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        const direction = ${rootBinding}.vec2(0, 0);
        if (${rootBinding}.isKeyDown("left")) direction.x = -1;
        if (${rootBinding}.isKeyDown("right")) direction.x = 1;
        if (${rootBinding}.isKeyDown("up")) direction.y = -1;
        if (${rootBinding}.isKeyDown("down")) direction.y = 1;
        if (!direction.isZero()) {
          ${binding}.move(direction.unit().scale(${system.speed}));
        }
      })`;
    }
  }
};

const buildMoveVector = (
  by: MoveBy | Velocity,
  bindings: Bindings,
  rootBinding: string,
) => {
  if (
    typeof by === "object" &&
    by !== null &&
    "type" in by &&
    by.type === "binding-ref"
  ) {
    return buildSystemArg(by, bindings);
  }

  if (typeof by === "object" && by !== null && "x" in by && "y" in by) {
    return `${rootBinding}.vec2(${by.x}, ${by.y})`;
  }

  throw new Error("Unsupported move vector");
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
  return events
    ?.map((e) => {
      const binding = bindings.get(getEventBindingKey(e.id));
      switch (e.type) {
        case "onKeyPress":
          return `const ${binding} = ${parentBinding}.onKeyPress(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks, bindings, parentBinding)}
        })`;
        case "onKeyDown":
          return `const ${binding} = ${parentBinding}.onKeyDown(${JSON.stringify(e.key)}, () => {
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
      if (c.type === "binding-ref") {
        return buildSystemArg(c, bindings);
      }

      return buildSystem(c, bindings, parentBinding);
    })
    .join(";\n");
}
