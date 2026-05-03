import T from "typebox";

import {
  getEventBindingKey,
  getEntityBindingKey,
  getSoundControllerBindingKey,
  buildBindingAccessExpression,
} from "../schema/binding-ref";
import { Schema } from "../schema";
import { visitEntityTree } from "./entity-tree";
import {
  validateInput,
  type CompileFailure,
} from "../validation/validate-input";
import type {
  BindingRefInput,
  ScalarExprInput,
  Vec2ExprInput,
} from "../schema/types";
import { kvStr, stringify } from "../lib/helper";

type CompiledInput = T.Static<typeof Schema>;
type GameOptions = CompiledInput["gameOptions"];
type RootEntity = CompiledInput["root"];
type Components = RootEntity["components"];
type Component = NonNullable<Components>[number];
type Systems = RootEntity["systems"];
type Sprites = CompiledInput["sprites"];
type Sounds = CompiledInput["sounds"];
type BitmapFonts = CompiledInput["bitmapFonts"];
type Events = RootEntity["events"];
type Callbacks = NonNullable<Events>[number]["callbacks"];
type System = NonNullable<Systems>[number];
type SystemArg = Extract<System, { type: "debug-log" }>["args"][number];
type Bindings = Map<string, string>;
type ScalarBinaryExpr = {
  type: "add" | "sub" | "mul" | "div";
  left: ScalarExprInput;
  right: ScalarExprInput;
};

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
const getSoundBindingKey = (id: string) => `sound:${id}`;
const toIdentifier = (value: string) => {
  const sanitized = value.replace(/[^A-Za-z0-9_$]/g, "_");
  const prefixed = /^[A-Za-z_$]/.test(sanitized) ? sanitized : `_${sanitized}`;

  return prefixed || "_binding";
};
const getSoundControllerVarName = (id: string) =>
  `soundController_${toIdentifier(id)}`;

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
  const soundsSrc = buildSounds(result.sounds, bindings);
  const bitmapFontsSrc = buildBitmapFonts(result.bitmapFonts, bindings);
  registerEntityBindings(result.root, bindings);
  registerNestedEventBindings(result.root, bindings);
  const rootEntitySrc = buildRootEntity(result.root, bindings, rootBinding);

  return {
    html: await bundleJsToHtml({
      htmlTemplate,
      jsSource: [
        rootSource,
        spritesSrc,
        soundsSrc,
        bitmapFontsSrc,
        rootEntitySrc,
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
    bindings.set(
      getEntityBindingKey(entity.id),
      `${toIdentifier(entity.name)}_${toIdentifier(entity.id)}`,
    );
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
        case "dir":
          return `{ dir: ${root}.vec2(${c.dir.x}, ${c.dir.y}) }`;
        case "pos":
          return `${root}.pos(${c.pos.x}, ${c.pos.y})`;
        case "rotate":
          return `${root}.rotate(${c.angle})`;
        case "scale":
          return typeof c.scale === "number"
            ? `${root}.scale(${c.scale})`
            : `${root}.scale(${c.scale.x}, ${c.scale.y})`;
        case "speed":
          return `{ speed: ${c.speed} }`;
        case "sprite":
          return `${root}.sprite(${stringify(bindings.get(getSpriteBindingKey(c.spriteId)))})`;
        case "velocity":
          return `{ velocity: ${root}.vec2(${c.velocity.x}, ${c.velocity.y}) }`;
        case "hex-color":
          return `${root}.color(${stringify(c.hex)})`;
        case "rgb-color":
          return `${root}.color(${c.r},${c.g},${c.b})`;
        case "opacity":
          return `${root}.opacity(${c.opacity})`;
        case "outline":
          const args = [String(c.width)];
          if (c.color !== undefined) args.push(stringify(c.color));
          if (c.opacity !== undefined) args.push(String(c.opacity));
          return `${root}.outline(${args.join(", ")})`;
        case "polygon":
          return `${root}.polygon([${c.vertices.map((v) => `${root}.vec2(${v.x}, ${v.y})`).join(", ")}])`;
        case "circle":
          return `${root}.circle(${c.radius})`;
        case "rect":
          return `${root}.rect(${c.width}, ${c.height})`;
        case "text":
          return `${root}.text(${stringify(c.content)}, ${kvStr(c, ["content"])})`;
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

const buildSounds = (sounds: Sounds, bindings: Bindings): string => {
  const root = bindings.get(ROOT_BINDING);
  return (sounds ?? [])
    .map((sound) => {
      bindings.set(getSoundBindingKey(sound.id), sound.name);
      return `${root}.loadSound(${JSON.stringify(sound.name)}, ${JSON.stringify(sound.src)});`;
    })
    .join("\n");
};

const buildBitmapFonts = (
  bitmapFonts: BitmapFonts,
  bindings: Bindings,
): string => {
  const root = bindings.get(ROOT_BINDING);

  return (bitmapFonts ?? [])
    .map((font) => {
      return `${root}.loadBitmapFont(${JSON.stringify(font.name)}, ${JSON.stringify(font.src)}, ${font.gridW}, ${font.gridH});`;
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
      return `${rootBinding}.debug.log(${system.args.map((arg) => buildValueExpression(arg, bindings, rootBinding)).join(",")})`;
    case "kaboom":
      return `${rootBinding}.addKaboom(${buildValueExpression(system.args[0], bindings, rootBinding)})`;
    case "destroy":
      return buildBindingRefExpression(system.args, bindings);
    case "move": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.move(${buildVec2Expression(system.by, bindings, rootBinding)})`;
    }
    case "rotate": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.angle = ${binding}.angle + ${buildScalarExpression(system.by as ScalarExprInput, bindings)}`;
    }
    case "set":
      return `${buildBindingRefExpression(system.target, bindings)} = ${buildValueExpression(system.value, bindings, rootBinding)}`;
    case "constant-velocity": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.move(${buildVec2Expression(system.velocity, bindings, rootBinding)});
      })`;
    }
    case "spin": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.angle = ${binding}.angle + (${buildScalarExpression(system.speed as ScalarExprInput, bindings)}) * ${rootBinding}.dt();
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
          ${binding}.move(direction.unit().scale(${buildScalarExpression(system.speed as ScalarExprInput, bindings)}));
        }
      })`;
    }
    case "sound-controller": {
      const sound = bindings.get(getSoundBindingKey(system.soundId));
      if (!sound) {
        throw new Error(`Unknown sound binding: ${system.soundId}`);
      }
      const soundControllerBinding = getSoundControllerVarName(system.id);
      bindings.set(
        getSoundControllerBindingKey(system.id),
        soundControllerBinding,
      );
      const soundControllerOptions = kvStr(system, [
        "id",
        "type",
        "soundId",
      ]);
      const hasSoundControllerOptions =
        soundControllerOptions !== "{}";
      return `
        const ${soundControllerBinding} = ${rootBinding}.play(${stringify(sound)}${hasSoundControllerOptions ? `, ${soundControllerOptions}` : ""});
      `;
    }
    case "resume-sound": {
      const soundController = bindings.get(
        getSoundControllerBindingKey(system.controller.soundControllerId),
      );
      if (!soundController) {
        throw new Error(
          `Unknown sound controller binding: ${system.controller.soundControllerId}`,
        );
      }

      return `${soundController}.paused = false;`;
    }
    case "pause-sound": {
      const soundController = bindings.get(
        getSoundControllerBindingKey(system.controller.soundControllerId),
      );
      if (!soundController) {
        throw new Error(
          `Unknown sound controller binding: ${system.controller.soundControllerId}`,
        );
      }

      return `${soundController}.paused = true;`;
    }
    case "toggle-sound": {
      const soundController = bindings.get(
        getSoundControllerBindingKey(system.controller.soundControllerId),
      );
      if (!soundController) {
        throw new Error(
          `Unknown sound controller binding: ${system.controller.soundControllerId}`,
        );
      }

      return `${soundController}.paused = !${soundController}.paused;`;
    }
    case "play-sound-once": {
      const sound = bindings.get(getSoundBindingKey(system.soundId));
      if (!sound) {
        throw new Error(`Unknown sound binding: ${system.soundId}`);
      }

      const soundOptions = kvStr(system, ["type", "soundId"]);
      const hasSoundOptions = soundOptions !== "{}";

      return `${rootBinding}.play(${stringify(sound)}${hasSoundOptions ? `, ${soundOptions}` : ""});`;
    }
    case "draw-rect": {
      const drawRectOptions = [
        `pos: ${buildVec2Expression(system.pos, bindings, rootBinding)}`,
        `width: ${buildScalarExpression(system.width as ScalarExprInput, bindings)}`,
        `height: ${buildScalarExpression(system.height as ScalarExprInput, bindings)}`,
      ];
      if (system.color !== undefined) {
        drawRectOptions.push(`color: ${stringify(system.color)}`);
      }

      return `${rootBinding}.drawRect({ ${drawRectOptions.join(", ")} })`;
    }
  }
};

const isBindingRef = (value: unknown): value is BindingRefInput => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "binding-ref"
  );
};

const isVec2Literal = (value: unknown): value is { x: number; y: number } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    "y" in value &&
    !("type" in value)
  );
};

const isScalarBinaryExpr = (value: unknown): value is ScalarBinaryExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    "left" in value &&
    "right" in value &&
    (value.type === "add" ||
      value.type === "sub" ||
      value.type === "mul" ||
      value.type === "div")
  );
};

const buildBindingRefExpression = (
  arg: BindingRefInput,
  bindings: Bindings,
) => {
  const binding =
    "entityId" in arg
      ? bindings.get(getEntityBindingKey(arg.entityId))
      : "soundControllerId" in arg
        ? bindings.get(getSoundControllerBindingKey(arg.soundControllerId))
        : bindings.get(getEventBindingKey(arg.eventId));

  if (!binding) {
    throw new Error("Unknown binding reference");
  }

  return "path" in arg
    ? buildBindingAccessExpression(binding, arg.path)
    : buildBindingAccessExpression(binding);
};

const buildScalarExpression = (
  expr: ScalarExprInput,
  bindings: Bindings,
): string => {
  const rootBinding = bindings.get(ROOT_BINDING)!;

  if (typeof expr === "number") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, bindings);
  }

  if (expr.type === "dt") {
    return `${rootBinding}.dt()`;
  }

  if (isScalarBinaryExpr(expr)) {
    switch (expr.type) {
      case "add":
        return `(${buildScalarExpression(expr.left, bindings)} + ${buildScalarExpression(expr.right, bindings)})`;
      case "sub":
        return `(${buildScalarExpression(expr.left, bindings)} - ${buildScalarExpression(expr.right, bindings)})`;
      case "mul":
        return `(${buildScalarExpression(expr.left, bindings)} * ${buildScalarExpression(expr.right, bindings)})`;
      case "div":
        return `(${buildScalarExpression(expr.left, bindings)} / ${buildScalarExpression(expr.right, bindings)})`;
    }
  }

  throw new Error("Unsupported scalar expression");
};

const buildVec2Expression = (
  expr: Vec2ExprInput,
  bindings: Bindings,
  rootBinding: string,
): string => {
  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr as BindingRefInput, bindings);
  }

  if (isVec2Literal(expr)) {
    return `${rootBinding}.vec2(${expr.x}, ${expr.y})`;
  }

  if (expr.type === "vec2") {
    return `${rootBinding}.vec2(${buildScalarExpression(expr.x as ScalarExprInput, bindings)}, ${buildScalarExpression(expr.y as ScalarExprInput, bindings)})`;
  }

  if (expr.type === "unit") {
    return `${buildVec2Expression(expr.value, bindings, rootBinding)}.unit()`;
  }

  if (expr.type === "scale") {
    return `${buildVec2Expression(expr.value, bindings, rootBinding)}.scale(${buildScalarExpression(expr.by as ScalarExprInput, bindings)})`;
  }

  throw new Error("Unsupported vec2 expression");
};

const buildValueExpression = (
  arg: SystemArg,
  bindings: Bindings,
  rootBinding: string,
) => {
  switch (typeof arg) {
    case "string":
    case "number":
    case "boolean":
      return JSON.stringify(arg);
    case "object":
      if (isBindingRef(arg)) {
        return buildBindingRefExpression(arg, bindings);
      }

      if (arg && "type" in arg && arg.type === "dt") {
        return buildScalarExpression(arg as ScalarExprInput, bindings);
      }

      if (isScalarBinaryExpr(arg)) {
        return buildScalarExpression(arg as ScalarExprInput, bindings);
      }

      return buildVec2Expression(arg as Vec2ExprInput, bindings, rootBinding);
  }

  throw new Error("Unsupported value expression");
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
        case "onKeyPressRepeat":
          return `const ${binding} = ${parentBinding}.onKeyPressRepeat(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks, bindings, parentBinding)}
        })`;
        case "onTouchStart":
          return `const ${binding} = ${parentBinding}.onTouchStart(() => {
            ${buildCallbacks(e.callbacks, bindings, parentBinding)}
        })`;
        case "onDraw":
          return `const ${binding} = ${parentBinding}.onDraw(() => {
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
        return buildBindingRefExpression(c, bindings);
      }

      return buildSystem(c, bindings, parentBinding);
    })
    .join(";\n");
}
