import T from "typebox";

import {
  getEventBindingKey,
  getEntityBindingKey,
  getSoundControllerBindingKey,
  buildBindingAccessExpression,
} from "../schema/binding-ref";
import { Schema } from "../schema";
import { System as SystemSchema } from "../schema/systems";
import { visitEntityTree } from "./entity-tree";
import {
  validateInput,
  type CompileFailure,
} from "../validation/validate-input";
import type {
  BooleanExprInput,
  BindingRefInput,
  CallArgInput,
  ScalarExprInput,
  StringExprInput,
  Vec2ExprInput,
} from "../schema/types";
import { kvStr, stringify } from "../lib/helper";

type CompiledInput = T.Static<typeof Schema>;
type GameOptions = CompiledInput["gameOptions"];
type RootEntity = CompiledInput["root"];
type Components = RootEntity["components"];
type Component = NonNullable<Components>[number];
type System = T.Static<typeof SystemSchema>;
type Systems = readonly System[] | undefined;
type Sprites = CompiledInput["sprites"];
type Sounds = CompiledInput["sounds"];
type BitmapFonts = CompiledInput["bitmapFonts"];
type Events = RootEntity["events"];
type Callbacks = readonly System[];
type SystemArg = Extract<System, { type: "debug-log" }>["args"][number];
type Bindings = Map<string, string>;
type BinaryExprType = "add" | "sub" | "mul" | "div";
type ScalarBinaryExpr = {
  type: BinaryExprType;
  left: ScalarExprInput;
  right: ScalarExprInput;
};
type ExprWithType<T extends string> = {
  type: T;
};
type StringConcatExpr = {
  type: "concat";
  parts: StringExprInput[];
};
type StringIfExpr = {
  type: "if";
  condition: BooleanExprInput;
  then: StringExprInput;
  else: StringExprInput;
};
type StringFixedExpr = {
  type: "fixed";
  value: ScalarExprInput;
  digits: number;
};
type BooleanNotExpr = {
  type: "not";
  value: BooleanExprInput;
};
type BooleanScalarComparisonExpr = {
  type: "eq" | "ne" | "gt" | "gte" | "lt" | "lte";
  left: ScalarExprInput;
  right: ScalarExprInput;
};
type ValueCallExpr = {
  type: "call";
  target: BindingRefInput;
  args?: CallArgInput[];
};
type UnitVec2Expr = {
  type: "unit";
  value: Vec2ExprInput;
};
type ScaleVec2Expr = {
  type: "scale";
  value: Vec2ExprInput;
  by: ScalarExprInput;
};
type BuildExpressionKind = "boolean" | "scalar" | "string" | "vec2" | "value";

type ExpressionBuildContext = {
  bindings: Bindings;
  rootBinding: string;
};
type ExpressionInputByKind = {
  boolean: BooleanExprInput;
  scalar: ScalarExprInput;
  string: StringExprInput;
  vec2: Vec2ExprInput;
  value: SystemArg;
};
type ExpressionOutputByKind = {
  boolean: string;
  scalar: string;
  string: string;
  vec2: string;
  value: string;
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
const getEventVarName = (id: string) => `event_${toIdentifier(id)}`;

const isExprType = <T extends string>(
  value: unknown,
  type: T,
): value is ExprWithType<T> => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === type
  );
};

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
  registerSoundControllerBindings(result.root, bindings);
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
      bindings.set(getEventBindingKey(event.id), getEventVarName(event.id));
    }
  });
};

const registerSoundControllerBindings = (
  root: RootEntity,
  bindings: Bindings,
) => {
  visitEntityTree(root, (entity) => {
    for (const system of (entity.systems ?? []) as System[]) {
      if (system.type === "sound-controller") {
        bindings.set(
          getSoundControllerBindingKey(system.id),
          getSoundControllerVarName(system.id),
        );
      }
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
  const systemsSrc = buildSystems(entity.systems as Systems, bindings, binding);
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
  const expressionContext: ExpressionBuildContext = {
    bindings,
    rootBinding: root!,
  };
  return (components || [])
    ?.map((c: Component) => {
      switch (c.type) {
        case "anchor":
          return `${root}.anchor(${JSON.stringify(c.anchor)})`;
        case "dir":
          return `{ dir: ${root}.vec2(${c.dir.x}, ${c.dir.y}) }`;
        case "pos":
          return `${root}.pos(${buildExpression("vec2", c.pos as Vec2ExprInput, expressionContext)})`;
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
          return `${root}.text(${buildExpression("string", (c.content ?? "") as StringExprInput, expressionContext)}, ${kvStr(c, ["content"])})`;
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
): string => {
  const rootBinding = bindings.get(ROOT_BINDING)!;
  const expressionContext: ExpressionBuildContext = {
    bindings,
    rootBinding,
  };

  switch (system.type) {
    case "debug-log":
      return `${rootBinding}.debug.log(${system.args.map((arg) => buildExpression("value", arg, expressionContext)).join(",")})`;
    case "kaboom":
      return `${rootBinding}.addKaboom(${buildExpression("value", system.args[0], expressionContext)})`;
    case "move": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.move(${buildExpression("vec2", system.by as Vec2ExprInput, expressionContext)})`;
    }
    case "rotate": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.angle = ${binding}.angle + ${buildExpression("scalar", system.by as ScalarExprInput, expressionContext)}`;
    }
    case "set":
      return `${buildBindingRefExpression(system.target, bindings)} = ${buildExpression("value", system.value, expressionContext)}`;
    case "constant-velocity": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.move(${buildExpression("vec2", system.velocity as Vec2ExprInput, expressionContext)});
      })`;
    }
    case "spin": {
      const binding = bindings.get(getEntityBindingKey(system.entityId));
      if (!binding) {
        throw new Error(`Unknown entity binding: ${system.entityId}`);
      }
      return `${binding}.onUpdate(() => {
        ${binding}.angle = ${binding}.angle + (${buildExpression("scalar", system.speed as ScalarExprInput, expressionContext)}) * ${rootBinding}.dt();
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
          ${binding}.move(direction.unit().scale(${buildExpression("scalar", system.speed as ScalarExprInput, expressionContext)}));
        }
      })`;
    }
    case "set-volume":
      return `${rootBinding}.setVolume(${buildExpression("scalar", system.value as ScalarExprInput, expressionContext)})`;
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
        `pos: ${buildExpression("vec2", system.pos as Vec2ExprInput, expressionContext)}`,
        `width: ${buildExpression("scalar", system.width as ScalarExprInput, expressionContext)}`,
        `height: ${buildExpression("scalar", system.height as ScalarExprInput, expressionContext)}`,
      ];
      if (system.color !== undefined) {
        drawRectOptions.push(`color: ${stringify(system.color)}`);
      }

      return `${rootBinding}.drawRect({ ${drawRectOptions.join(", ")} })`;
    }
    case "call":
      return buildBindingInvocationExpression(
        system.target,
        system.args,
        expressionContext,
      );
    case "if": {
      const thenSystems = system.then as System[];
      const elseSystems = (system.else ?? []) as System[];
      const thenSrc: string = thenSystems
        .map((s) => buildSystem(s, bindings, _parentBinding))
        .join(";\n");
      const elseSrc: string = elseSystems.length
        ? elseSystems.map((s) => buildSystem(s, bindings, _parentBinding)).join(";\n")
        : "";

      return elseSrc
        ? `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
        ${thenSrc}
      } else {
        ${elseSrc}
      }`
        : `if (${buildExpression("boolean", system.condition as BooleanExprInput, expressionContext)}) {
        ${thenSrc}
      }`;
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

const isCallSegment = (
  value: unknown,
): value is { type: "call"; name: string } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "call" &&
    "name" in value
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

const isStringConcatExpr = (value: unknown): value is StringConcatExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "parts" in value &&
    isExprType(value, "concat")
  );
};

const isStringIfExpr = (value: unknown): value is StringIfExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "condition" in value &&
    "then" in value &&
    "else" in value &&
    isExprType(value, "if")
  );
};

const isStringFixedExpr = (value: unknown): value is StringFixedExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    "digits" in value &&
    isExprType(value, "fixed")
  );
};

const isBooleanNotExpr = (value: unknown): value is BooleanNotExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    isExprType(value, "not")
  );
};

const isBooleanScalarComparisonExpr = (
  value: unknown,
): value is BooleanScalarComparisonExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "left" in value &&
    "right" in value &&
    "type" in value &&
    (value.type === "eq" ||
      value.type === "ne" ||
      value.type === "gt" ||
      value.type === "gte" ||
      value.type === "lt" ||
      value.type === "lte")
  );
};

const isValueCallExpr = (value: unknown): value is ValueCallExpr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "target" in value &&
    isExprType(value, "call")
  );
};

const isCenterExpr = (value: unknown): value is ExprWithType<"center"> => {
  return isExprType(value, "center");
};

const isUnitVec2Expr = (
  value: unknown,
): value is UnitVec2Expr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    isExprType(value, "unit")
  );
};

const isScaleVec2Expr = (
  value: unknown,
): value is ScaleVec2Expr => {
  return (
    typeof value === "object" &&
    value !== null &&
    "value" in value &&
    "by" in value &&
    isExprType(value, "scale")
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

const buildBindingInvocationExpression = (
  arg: BindingRefInput,
  args: CallArgInput[],
  context: ExpressionBuildContext,
) => {
  if (!("path" in arg) || !arg.path || arg.path.length === 0) {
    throw new Error("Call target must include a callable path");
  }

  const lastSegment = arg.path[arg.path.length - 1];
  if (!isCallSegment(lastSegment)) {
    throw new Error("Call target path must end with a call segment");
  }

  const methodPath = arg.path.slice(0, -1);
  const binding =
    "entityId" in arg
      ? context.bindings.get(getEntityBindingKey(arg.entityId))
      : "soundControllerId" in arg
        ? context.bindings.get(getSoundControllerBindingKey(arg.soundControllerId))
        : context.bindings.get(getEventBindingKey(arg.eventId));

  if (!binding) {
    throw new Error("Unknown binding reference");
  }

  const targetExpression = methodPath.length > 0
    ? buildBindingAccessExpression(binding, methodPath)
    : binding;
  const argExpressions = args.map((value) =>
    buildExpression("value", value, context),
  );

  return `${targetExpression}.${lastSegment.name}(${argExpressions.join(", ")})`;
};

const buildExpression = <K extends BuildExpressionKind>(
  kind: K,
  expr: ExpressionInputByKind[K],
  context: ExpressionBuildContext,
): ExpressionOutputByKind[K] => {
  switch (kind) {
    case "boolean":
      return buildBooleanExpression(
        expr as ExpressionInputByKind["boolean"],
        context,
      ) as ExpressionOutputByKind[K];
    case "scalar":
      return buildScalarExpression(
        expr as ExpressionInputByKind["scalar"],
        context,
      ) as ExpressionOutputByKind[K];
    case "string":
      return buildStringExpression(
        expr as ExpressionInputByKind["string"],
        context,
      ) as ExpressionOutputByKind[K];
    case "vec2":
      return buildVec2Expression(
        expr as ExpressionInputByKind["vec2"],
        context,
      ) as ExpressionOutputByKind[K];
    case "value":
      return buildValueExpression(
        expr as ExpressionInputByKind["value"],
        context,
      ) as ExpressionOutputByKind[K];
  }
};

const buildBooleanExpression = (
  expr: BooleanExprInput,
  context: ExpressionBuildContext,
): string => {
  if (typeof expr === "boolean") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context.bindings);
  }

  if (isBooleanNotExpr(expr)) {
    return `(!${buildExpression("boolean", expr.value, context)})`;
  }

  if (isBooleanScalarComparisonExpr(expr)) {
    const left = buildExpression("scalar", expr.left, context);
    const right = buildExpression("scalar", expr.right, context);
    const operator = expr.type === "eq"
      ? "==="
      : expr.type === "ne"
        ? "!=="
        : expr.type === "gt"
          ? ">"
          : expr.type === "gte"
            ? ">="
            : expr.type === "lt"
              ? "<"
              : "<=";

    return `(${left} ${operator} ${right})`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(
      expr.target,
      expr.args ?? [],
      context,
    );
  }

  throw new Error("Unsupported boolean expression");
};

const buildScalarExpression = (
  expr: ScalarExprInput,
  context: ExpressionBuildContext,
): string => {
  if (typeof expr === "number") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context.bindings);
  }

  if (isExprType(expr, "dt")) {
    return `${context.rootBinding}.dt()`;
  }

  if (isExprType(expr, "width")) {
    return `${context.rootBinding}.width()`;
  }

  if (isExprType(expr, "height")) {
    return `${context.rootBinding}.height()`;
  }

  if (isScalarBinaryExpr(expr)) {
    switch (expr.type) {
      case "add":
        return `(${buildExpression("scalar", expr.left, context)} + ${buildExpression("scalar", expr.right, context)})`;
      case "sub":
        return `(${buildExpression("scalar", expr.left, context)} - ${buildExpression("scalar", expr.right, context)})`;
      case "mul":
        return `(${buildExpression("scalar", expr.left, context)} * ${buildExpression("scalar", expr.right, context)})`;
      case "div":
        return `(${buildExpression("scalar", expr.left, context)} / ${buildExpression("scalar", expr.right, context)})`;
    }
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(
      expr.target,
      expr.args ?? [],
      context,
    );
  }

  throw new Error("Unsupported scalar expression");
};

const buildStringExpression = (
  expr: StringExprInput,
  context: ExpressionBuildContext,
): string => {
  if (typeof expr === "string") {
    return JSON.stringify(expr);
  }

  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr, context.bindings);
  }

  if (isStringConcatExpr(expr)) {
    return expr.parts
      .map((part) => buildExpression("string", part, context))
      .join(" + ");
  }

  if (isStringIfExpr(expr)) {
    return `(${buildExpression("boolean", expr.condition, context)} ? ${buildExpression("string", expr.then, context)} : ${buildExpression("string", expr.else, context)})`;
  }

  if (isStringFixedExpr(expr)) {
    return `${buildExpression("scalar", expr.value, context)}.toFixed(${expr.digits})`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(
      expr.target,
      expr.args ?? [],
      context,
    );
  }

  throw new Error("Unsupported string expression");
};

const buildVec2Expression = (
  expr: Vec2ExprInput,
  context: ExpressionBuildContext,
): string => {
  if (isBindingRef(expr)) {
    return buildBindingRefExpression(expr as BindingRefInput, context.bindings);
  }

  if (isVec2Literal(expr)) {
    return `${context.rootBinding}.vec2(${expr.x}, ${expr.y})`;
  }

  if (isExprType(expr, "vec2")) {
    return `${context.rootBinding}.vec2(${buildExpression("scalar", expr.x as ScalarExprInput, context)}, ${buildExpression("scalar", expr.y as ScalarExprInput, context)})`;
  }

  if (isCenterExpr(expr)) {
    return `${context.rootBinding}.center()`;
  }

  if (isValueCallExpr(expr)) {
    return buildBindingInvocationExpression(
      expr.target,
      expr.args ?? [],
      context,
    );
  }

  if (isUnitVec2Expr(expr)) {
    return `${buildExpression("vec2", expr.value, context)}.unit()`;
  }

  if (isScaleVec2Expr(expr)) {
    return `${buildExpression("vec2", expr.value, context)}.scale(${buildExpression("scalar", expr.by as ScalarExprInput, context)})`;
  }

  throw new Error("Unsupported vec2 expression");
};

const buildValueExpression = (
  arg: SystemArg,
  context: ExpressionBuildContext,
) => {
  if (
    typeof arg === "string" ||
    isStringConcatExpr(arg) ||
    isStringIfExpr(arg) ||
    isStringFixedExpr(arg)
  ) {
    return buildExpression("string", arg as StringExprInput, context);
  }

  if (typeof arg === "boolean" || isBooleanNotExpr(arg)) {
    return buildExpression("boolean", arg as BooleanExprInput, context);
  }

  if (
    typeof arg === "number" ||
    isBindingRef(arg) ||
    isExprType(arg, "dt") ||
    isExprType(arg, "width") ||
    isExprType(arg, "height") ||
    isScalarBinaryExpr(arg) ||
    isValueCallExpr(arg)
  ) {
    return buildExpression("scalar", arg as ScalarExprInput, context);
  }

  return buildExpression("vec2", arg as Vec2ExprInput, context);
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
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onKeyDown":
          return `const ${binding} = ${parentBinding}.onKeyDown(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onKeyPressRepeat":
          return `const ${binding} = ${parentBinding}.onKeyPressRepeat(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onTouchStart":
          return `const ${binding} = ${parentBinding}.onTouchStart(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onDraw":
          return `const ${binding} = ${parentBinding}.onDraw(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onUpdate":
          return `const ${binding} = ${parentBinding}.onUpdate(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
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
    .map((c) => buildSystem(c, bindings, parentBinding))
    .join(";\n");
}
