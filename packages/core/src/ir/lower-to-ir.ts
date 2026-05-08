import T from "typebox";
import type {
  AnchorComponent,
  BindingPathSegment,
  BindingRef,
  BitmapFontAsset,
  BooleanExpression,
  CallPathSegment,
  CircleComponent,
  Component,
  ConcatExpression,
  ConstantVelocityStatement,
  DebugLogStatement,
  DirComponent,
  DrawRectStatement,
  DtExpression,
  Entity,
  EntityBindingRef,
  Event,
  EventBindingRef,
  FixedStringExpression,
  Game,
  GameOptions,
  HeightExpression,
  HexColorComponent,
  IfStatement,
  InputKey,
  IsKeyDownExpression,
  KaboomStatement,
  LetStatement,
  LocalBindingRef,
  MoveStatement,
  NotExpression,
  OnDrawEvent,
  OnKeyDownEvent,
  OnKeyPressEvent,
  OnKeyPressRepeatEvent,
  OnTouchStartEvent,
  OnUpdateEvent,
  OpacityComponent,
  OutlineComponent,
  PauseSoundStatement,
  PlaySoundOnceStatement,
  PolygonComponent,
  PosComponent,
  PropertyPathSegment,
  RectComponent,
  ResumeSoundStatement,
  RgbColorComponent,
  RotateComponent,
  RotateStatement,
  ScalarBinaryExpression,
  ScalarComparisonExpression,
  ScalarExpression,
  ScaleComponent,
  ScaleVec2Expression,
  SetStatement,
  SetVolumeStatement,
  SoundAsset,
  SoundControllerBindingRef,
  SoundControllerStatement,
  SpeedComponent,
  SpinStatement,
  SpriteAsset,
  SpriteComponent,
  Statement,
  StringExpression,
  StringIfExpression,
  StringLiteralExpression,
  TextComponent,
  ToggleSoundStatement,
  UnitVec2Expression,
  ValueCallExpression,
  ValueExpression,
  Vec2ConstructorExpression,
  Vec2Expression,
  Vec2LiteralExpression,
  VelocityComponent,
  WidthExpression,
  ArrowKeysMovementStatement,
  CenterExpression,
  ScalarLiteralExpression,
  BooleanLiteralExpression,
} from "@7play/types/ir";
import type {
  BindingPathSegmentInput,
  BindingRefInput,
  BooleanExprInput,
  StringExprInput,
  Vec2ExprInput,
  ScalarExprInput,
  CallArgInput,
  Vec2Input,
} from "@7play/types/schema/types";
import { Schema, type EntityInput, Event as EventSchema } from "@7play/types/schema";
import { Component as ComponentSchema } from "@7play/types/schema/components";
import { System as SystemSchema } from "@7play/types/schema/systems";
type CompiledInput = T.Static<typeof Schema>;
type EventInput = T.Static<typeof EventSchema>;
type ComponentInput = T.Static<typeof ComponentSchema>;
type SystemInput = T.Static<typeof SystemSchema>;
type ValueCallInput = {
  type: "call";
  target: BindingRefInput;
  args?: CallArgInput[];
};
type ScalarBinaryExprInput = {
  type: "add" | "sub" | "mul" | "div";
  left: ScalarExprInput;
  right: ScalarExprInput;
};
type IsKeyDownExprInput = {
  type: "is-key-down";
  key: string;
};
type BooleanNotExprInput = {
  type: "not";
  value: BooleanExprInput;
};
type ScalarComparisonExprInput = {
  type: "eq" | "ne" | "gt" | "gte" | "lt" | "lte";
  left: ScalarExprInput;
  right: ScalarExprInput;
};
type StringConcatExprInput = {
  type: "concat";
  parts: StringExprInput[];
};
type StringIfExprInput = {
  type: "if";
  condition: BooleanExprInput;
  then: StringExprInput;
  else: StringExprInput;
};
type StringFixedExprInput = {
  type: "fixed";
  value: ScalarExprInput;
  digits: number;
};
type Vec2ConstructorExprInput = {
  type: "vec2";
  x: ScalarExprInput;
  y: ScalarExprInput;
};
type UnitVec2ExprInput = {
  type: "unit";
  value: Vec2ExprInput;
};
type ScaleVec2ExprInput = {
  type: "scale";
  value: Vec2ExprInput;
  by: ScalarExprInput;
};

const INPUT_KEYS = new Set<string>([
  "f1",
  "f2",
  "f3",
  "f4",
  "f5",
  "f6",
  "f7",
  "f8",
  "f9",
  "f10",
  "f11",
  "f12",
  "`",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
  "-",
  "+",
  "=",
  "q",
  "w",
  "e",
  "r",
  "t",
  "y",
  "u",
  "i",
  "o",
  "p",
  "[",
  "]",
  "\\",
  "a",
  "s",
  "d",
  "f",
  "g",
  "h",
  "j",
  "k",
  "l",
  ";",
  "'",
  "z",
  "x",
  "c",
  "v",
  "b",
  "n",
  "m",
  ",",
  ".",
  "/",
  "escape",
  "backspace",
  "enter",
  "tab",
  "control",
  "alt",
  "meta",
  "space",
  " ",
  "left",
  "right",
  "up",
  "down",
  "shift",
]);

export const lowerToIR = (input: CompiledInput): Game => {
  return {
    kind: "Game",
    gameOptions: input.gameOptions ? lowerGameOptionsToIR(input.gameOptions) : undefined,
    root: lowerEntityToIR(input.root),
    sprites: input.sprites?.map(lowerSpriteAssetToIR),
    sounds: input.sounds?.map(lowerSoundAssetToIR),
    bitmapFonts: input.bitmapFonts?.map(lowerBitmapFontAssetToIR),
  };
};

export const lowerEntityToIR = (entity: EntityInput): Entity => {
  const children = entity.children as EntityInput[] | undefined;
  const components = entity.components as ComponentInput[] | undefined;
  const systems = entity.systems as SystemInput[] | undefined;

  return {
    kind: "Entity",
    id: entity.id,
    name: entity.name,
    children: children?.map((child) => lowerEntityToIR(child)),
    events: entity.events?.map(lowerEventToIR),
    components: components?.map(lowerComponentToIR),
    systems: systems?.map(lowerStatementToIR),
  };
};

export const lowerEventToIR = (event: EventInput): Event => {
  const callbacks = event.callbacks as SystemInput[];

  switch (event.type) {
    case "onDraw":
      return {
        id: event.id,
        kind: "OnDrawEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnDrawEvent;
    case "onKeyDown":
      return {
        id: event.id,
        key: lowerInputKey(event.key),
        kind: "OnKeyDownEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnKeyDownEvent;
    case "onKeyPress":
      return {
        id: event.id,
        key: lowerInputKey(event.key),
        kind: "OnKeyPressEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnKeyPressEvent;
    case "onKeyPressRepeat":
      return {
        id: event.id,
        key: lowerInputKey(event.key),
        kind: "OnKeyPressRepeatEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnKeyPressRepeatEvent;
    case "onTouchStart":
      return {
        id: event.id,
        kind: "OnTouchStartEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnTouchStartEvent;
    case "onUpdate":
      return {
        id: event.id,
        kind: "OnUpdateEvent",
        callbacks: callbacks.map((callback) => lowerStatementToIR(callback)),
      } satisfies OnUpdateEvent;
  }
};

export const lowerComponentToIR = (component: ComponentInput): Component => {
  switch (component.type) {
    case "anchor":
      return {
        kind: "AnchorComponent",
        anchor: component.anchor,
      } satisfies AnchorComponent;
    case "sprite":
      return {
        kind: "SpriteComponent",
        spriteId: component.spriteId,
      } satisfies SpriteComponent;
    case "dir":
      return {
        kind: "DirComponent",
        dir: lowerVec2LiteralExpression(component.dir as Vec2Input),
      } satisfies DirComponent;
    case "pos":
      return {
        kind: "PosComponent",
        pos: lowerVec2Expression(component.pos as Vec2ExprInput),
      } satisfies PosComponent;
    case "rotate":
      return {
        kind: "RotateComponent",
        angle: component.angle,
      } satisfies RotateComponent;
    case "scale":
      return {
        kind: "ScaleComponent",
        scale:
          typeof component.scale === "number"
            ? component.scale
            : lowerVec2LiteralExpression(component.scale as Vec2Input),
      } satisfies ScaleComponent;
    case "speed":
      return {
        kind: "SpeedComponent",
        speed: component.speed,
      } satisfies SpeedComponent;
    case "velocity":
      return {
        kind: "VelocityComponent",
        velocity: lowerVec2LiteralExpression(component.velocity as Vec2Input),
      } satisfies VelocityComponent;
    case "rect":
      return {
        kind: "RectComponent",
        width: component.width,
        height: component.height,
      } satisfies RectComponent;
    case "circle":
      return {
        kind: "CircleComponent",
        radius: component.radius,
      } satisfies CircleComponent;
    case "rgb-color":
      return {
        kind: "RgbColorComponent",
        r: component.r,
        g: component.g,
        b: component.b,
      } satisfies RgbColorComponent;
    case "hex-color":
      return {
        kind: "HexColorComponent",
        hex: component.hex,
      } satisfies HexColorComponent;
    case "outline":
      return {
        kind: "OutlineComponent",
        width: component.width,
        color: component.color,
        opacity: component.opacity,
      } satisfies OutlineComponent;
    case "text":
      return {
        kind: "TextComponent",
        content: component.content
          ? lowerStringExpression(component.content as StringExprInput)
          : undefined,
        size: component.size,
        width: component.width,
        font: component.font,
      } satisfies TextComponent;
    case "polygon":
      return {
        kind: "PolygonComponent",
        vertices: component.vertices.map((vertex) =>
          lowerVec2LiteralExpression(vertex as Vec2Input),
        ),
      } satisfies PolygonComponent;
    case "opacity":
      return {
        kind: "OpacityComponent",
        opacity: component.opacity,
      } satisfies OpacityComponent;
  }
};

export const lowerStatementToIR = (system: SystemInput): Statement => {
  switch (system.type) {
    case "debug-log":
      return {
        kind: "DebugLogStatement",
        args: system.args.map((arg) => lowerValueExpression(arg as CallArgInput)),
      } satisfies DebugLogStatement;
    case "kaboom":
      return {
        kind: "KaboomStatement",
        position: lowerVec2Expression(system.position as Vec2ExprInput),
      } satisfies KaboomStatement;
    case "move":
      return {
        kind: "MoveStatement",
        entityId: system.entityId,
        by: lowerVec2Expression(system.by as Vec2ExprInput),
      } satisfies MoveStatement;
    case "rotate":
      return {
        kind: "RotateStatement",
        entityId: system.entityId,
        by: lowerScalarExpression(system.by as ScalarExprInput),
      } satisfies RotateStatement;
    case "constant-velocity":
      return {
        kind: "ConstantVelocityStatement",
        entityId: system.entityId,
        velocity: lowerVec2Expression(system.velocity as Vec2ExprInput),
      } satisfies ConstantVelocityStatement;
    case "spin":
      return {
        kind: "SpinStatement",
        entityId: system.entityId,
        speed: lowerScalarExpression(system.speed as ScalarExprInput),
      } satisfies SpinStatement;
    case "arrow-keys-movement":
      return {
        kind: "ArrowKeysMovementStatement",
        entityId: system.entityId,
        speed: lowerScalarExpression(system.speed as ScalarExprInput),
      } satisfies ArrowKeysMovementStatement;
    case "set":
      return {
        kind: "SetStatement",
        target: lowerBindingRef(system.target as BindingRefInput),
        value: lowerValueExpression(system.value as CallArgInput),
      } satisfies SetStatement;
    case "let":
      return {
        kind: "LetStatement",
        id: system.id,
        value: lowerValueExpression(system.value as CallArgInput),
      } satisfies LetStatement;
    case "if":
      const thenStatements = system.then as SystemInput[];
      const elseStatements = system.else as SystemInput[] | undefined;
      return {
        kind: "IfStatement",
        condition: lowerBooleanExpression(system.condition as BooleanExprInput),
        then: thenStatements.map((statement) => lowerStatementToIR(statement)),
        else: elseStatements?.map((statement) => lowerStatementToIR(statement)),
      } satisfies IfStatement;
    case "call":
      return {
        kind: "CallStatement",
        target: lowerBindingRef(system.target as BindingRefInput),
        args: ((system.args ?? []) as CallArgInput[]).map((arg) => lowerValueExpression(arg)),
      };
    case "set-volume":
      return {
        kind: "SetVolumeStatement",
        value: lowerScalarExpression(system.value as ScalarExprInput),
      } satisfies SetVolumeStatement;
    case "sound-controller":
      return {
        kind: "SoundControllerStatement",
        id: system.id,
        soundId: system.soundId,
        loop: system.loop,
        paused: system.paused,
        volume: system.volume,
        speed: system.speed,
      } satisfies SoundControllerStatement;
    case "resume-sound":
      return {
        kind: "ResumeSoundStatement",
        controller: lowerBindingRef(
          system.controller as BindingRefInput,
        ) as SoundControllerBindingRef,
      } satisfies ResumeSoundStatement;
    case "pause-sound":
      return {
        kind: "PauseSoundStatement",
        controller: lowerBindingRef(
          system.controller as BindingRefInput,
        ) as SoundControllerBindingRef,
      } satisfies PauseSoundStatement;
    case "toggle-sound":
      return {
        kind: "ToggleSoundStatement",
        controller: lowerBindingRef(
          system.controller as BindingRefInput,
        ) as SoundControllerBindingRef,
      } satisfies ToggleSoundStatement;
    case "play-sound-once":
      return {
        kind: "PlaySoundOnceStatement",
        soundId: system.soundId,
        loop: system.loop,
        paused: system.paused,
        volume: system.volume,
        speed: system.speed,
        detune: system.detune,
      } satisfies PlaySoundOnceStatement;
    case "draw-rect":
      return {
        kind: "DrawRectStatement",
        pos: lowerVec2Expression(system.pos as Vec2ExprInput),
        width: lowerScalarExpression(system.width as ScalarExprInput),
        height: lowerScalarExpression(system.height as ScalarExprInput),
        color: system.color,
      } satisfies DrawRectStatement;
  }
};

export const lowerValueExpression = (value: CallArgInput): ValueExpression => {
  if (typeof value === "boolean") {
    return {
      kind: "BooleanLiteralExpression",
      value,
    } satisfies BooleanLiteralExpression;
  }

  if (typeof value === "number") {
    return {
      kind: "ScalarLiteralExpression",
      value,
    } satisfies ScalarLiteralExpression;
  }

  if (typeof value === "string") {
    return {
      kind: "StringLiteralExpression",
      value,
    } satisfies StringLiteralExpression;
  }

  if (isBindingRef(value)) {
    return lowerBindingRef(value);
  }

  if (isScalarExpressionInput(value)) {
    return lowerScalarExpression(value);
  }

  if (isBooleanExpressionInput(value)) {
    return lowerBooleanExpression(value);
  }

  if (isStringExpressionInput(value)) {
    return lowerStringExpression(value);
  }

  if (isVec2ExpressionInput(value)) {
    return lowerVec2Expression(value);
  }

  throw new Error("Unsupported value expression");
};

export const lowerScalarExpression = (value: ScalarExprInput): ScalarExpression => {
  if (typeof value === "number") {
    return {
      kind: "ScalarLiteralExpression",
      value,
    } satisfies ScalarLiteralExpression;
  }

  if (isBindingRef(value)) {
    return lowerBindingRef(value);
  }

  if (hasType(value, "dt")) {
    return { kind: "DtExpression" } satisfies DtExpression;
  }

  if (hasType(value, "width")) {
    return { kind: "WidthExpression" } satisfies WidthExpression;
  }

  if (hasType(value, "height")) {
    return { kind: "HeightExpression" } satisfies HeightExpression;
  }

  if (isScalarBinaryExprInput(value)) {
    return {
      kind: "ScalarBinaryExpression",
      operator: value.type,
      left: lowerScalarExpression(value.left),
      right: lowerScalarExpression(value.right),
    } satisfies ScalarBinaryExpression;
  }

  if (isValueCallInput(value)) {
    return lowerValueCallExpression(value);
  }

  throw new Error("Unsupported scalar expression");
};

export const lowerBooleanExpression = (value: BooleanExprInput): BooleanExpression => {
  if (typeof value === "boolean") {
    return {
      kind: "BooleanLiteralExpression",
      value,
    } satisfies BooleanLiteralExpression;
  }

  if (isBindingRef(value)) {
    return lowerBindingRef(value);
  }

  if (isIsKeyDownExprInput(value)) {
    return {
      kind: "IsKeyDownExpression",
      key: lowerInputKey(value.key),
    } satisfies IsKeyDownExpression;
  }

  if (isBooleanNotExprInput(value)) {
    return {
      kind: "NotExpression",
      value: lowerBooleanExpression(value.value),
    } satisfies NotExpression;
  }

  if (isScalarComparisonExprInput(value)) {
    return {
      kind: "ScalarComparisonExpression",
      operator: value.type,
      left: lowerScalarExpression(value.left),
      right: lowerScalarExpression(value.right),
    } satisfies ScalarComparisonExpression;
  }

  if (isValueCallInput(value)) {
    return lowerValueCallExpression(value);
  }

  throw new Error("Unsupported boolean expression");
};

export const lowerStringExpression = (value: StringExprInput): StringExpression => {
  if (typeof value === "string") {
    return {
      kind: "StringLiteralExpression",
      value,
    } satisfies StringLiteralExpression;
  }

  if (isBindingRef(value)) {
    return lowerBindingRef(value);
  }

  if (isStringConcatExprInput(value)) {
    return {
      kind: "ConcatExpression",
      parts: value.parts.map(lowerStringExpression),
    } satisfies ConcatExpression;
  }

  if (isStringIfExprInput(value)) {
    return {
      kind: "StringIfExpression",
      condition: lowerBooleanExpression(value.condition),
      then: lowerStringExpression(value.then),
      else: lowerStringExpression(value.else),
    } satisfies StringIfExpression;
  }

  if (isStringFixedExprInput(value)) {
    return {
      kind: "FixedStringExpression",
      value: lowerScalarExpression(value.value),
      digits: value.digits,
    } satisfies FixedStringExpression;
  }

  if (isValueCallInput(value)) {
    return lowerValueCallExpression(value);
  }

  throw new Error("Unsupported string expression");
};

export const lowerVec2Expression = (value: Vec2ExprInput): Vec2Expression => {
  if (isVec2Literal(value)) {
    return lowerVec2LiteralExpression(value);
  }

  if (isBindingRef(value)) {
    return lowerBindingRef(value);
  }

  if (isVec2ConstructorExprInput(value)) {
    return {
      kind: "Vec2ConstructorExpression",
      x: lowerScalarExpression(value.x),
      y: lowerScalarExpression(value.y),
    } satisfies Vec2ConstructorExpression;
  }

  if (hasType(value, "center")) {
    return { kind: "CenterExpression" } satisfies CenterExpression;
  }

  if (isUnitVec2ExprInput(value)) {
    return {
      kind: "UnitVec2Expression",
      value: lowerVec2Expression(value.value),
    } satisfies UnitVec2Expression;
  }

  if (isScaleVec2ExprInput(value)) {
    return {
      kind: "ScaleVec2Expression",
      value: lowerVec2Expression(value.value),
      by: lowerScalarExpression(value.by),
    } satisfies ScaleVec2Expression;
  }

  if (isValueCallInput(value)) {
    return lowerValueCallExpression(value);
  }

  throw new Error("Unsupported vec2 expression");
};

export const lowerBindingRef = (bindingRef: BindingRefInput): BindingRef => {
  const path = bindingRef.path?.map(lowerBindingPathSegment);

  if ("entityId" in bindingRef) {
    return {
      kind: "EntityBindingRef",
      entityId: bindingRef.entityId,
      path,
    } satisfies EntityBindingRef;
  }

  if ("eventId" in bindingRef) {
    return {
      kind: "EventBindingRef",
      eventId: bindingRef.eventId,
      path,
    } satisfies EventBindingRef;
  }

  if ("soundControllerId" in bindingRef) {
    return {
      kind: "SoundControllerBindingRef",
      soundControllerId: bindingRef.soundControllerId,
      path,
    } satisfies SoundControllerBindingRef;
  }

  return {
    kind: "LocalBindingRef",
    localId: bindingRef.localId,
    path,
  } satisfies LocalBindingRef;
};

export const lowerBindingPathSegment = (segment: BindingPathSegmentInput): BindingPathSegment => {
  if (typeof segment === "string") {
    return {
      kind: "PropertyPathSegment",
      name: segment,
    } satisfies PropertyPathSegment;
  }

  return {
    kind: "CallPathSegment",
    name: segment.name,
  } satisfies CallPathSegment;
};

const lowerValueCallExpression = (
  value: Extract<
    ScalarExprInput | BooleanExprInput | StringExprInput | Vec2ExprInput,
    { type: "call" }
  >,
): ValueCallExpression => {
  return {
    kind: "ValueCallExpression",
    target: lowerBindingRef(value.target),
    args: value.args?.map(lowerValueExpression),
  };
};

const lowerGameOptionsToIR = (
  gameOptions: NonNullable<CompiledInput["gameOptions"]>,
): GameOptions => {
  return {
    kind: "GameOptions",
    background: gameOptions.background,
    backgroundAudio: gameOptions.backgroundAudio,
  };
};

const lowerSpriteAssetToIR = (
  sprite: NonNullable<CompiledInput["sprites"]>[number],
): SpriteAsset => {
  return {
    kind: "SpriteAsset",
    id: sprite.id,
    name: sprite.name,
    src: sprite.src,
  };
};

const lowerSoundAssetToIR = (sound: NonNullable<CompiledInput["sounds"]>[number]): SoundAsset => {
  return {
    kind: "SoundAsset",
    id: sound.id,
    name: sound.name,
    src: sound.src,
  };
};

const lowerBitmapFontAssetToIR = (
  bitmapFont: NonNullable<CompiledInput["bitmapFonts"]>[number],
): BitmapFontAsset => {
  return {
    kind: "BitmapFontAsset",
    id: bitmapFont.id,
    name: bitmapFont.name,
    src: bitmapFont.src,
    gridW: bitmapFont.gridW,
    gridH: bitmapFont.gridH,
  };
};

const lowerVec2LiteralExpression = (vec2: Vec2Input): Vec2LiteralExpression => {
  return {
    kind: "Vec2LiteralExpression",
    x: vec2.x,
    y: vec2.y,
  };
};

const lowerInputKey = (key: string): InputKey => {
  if (INPUT_KEYS.has(key)) {
    return key as InputKey;
  }

  throw new Error(`Unsupported input key: ${key}`);
};

const isBindingRef = (value: unknown): value is BindingRefInput => {
  return (
    typeof value === "object" && value !== null && "type" in value && value.type === "binding-ref"
  );
};

const hasType = <K extends string>(value: unknown, type: K): value is { type: K } => {
  return typeof value === "object" && value !== null && "type" in value && value.type === type;
};

const isVec2Literal = (value: unknown): value is Vec2Input => {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    "y" in value &&
    typeof value.x === "number" &&
    typeof value.y === "number" &&
    (!("type" in value) || value.type !== "vec2")
  );
};

const isScalarExpressionInput = (value: unknown): value is ScalarExprInput => {
  return (
    typeof value === "number" ||
    isBindingRef(value) ||
    hasType(value, "dt") ||
    hasType(value, "width") ||
    hasType(value, "height") ||
    isScalarBinaryExprInput(value) ||
    isValueCallInput(value)
  );
};

const isBooleanExpressionInput = (value: unknown): value is BooleanExprInput => {
  return (
    typeof value === "boolean" ||
    isBindingRef(value) ||
    isIsKeyDownExprInput(value) ||
    isBooleanNotExprInput(value) ||
    isScalarComparisonExprInput(value) ||
    isValueCallInput(value)
  );
};

const isStringExpressionInput = (value: unknown): value is StringExprInput => {
  return (
    typeof value === "string" ||
    isBindingRef(value) ||
    isStringConcatExprInput(value) ||
    isStringIfExprInput(value) ||
    isStringFixedExprInput(value) ||
    isValueCallInput(value)
  );
};

const isVec2ExpressionInput = (value: unknown): value is Vec2ExprInput => {
  return (
    isVec2Literal(value) ||
    isBindingRef(value) ||
    isVec2ConstructorExprInput(value) ||
    hasType(value, "center") ||
    isUnitVec2ExprInput(value) ||
    isScaleVec2ExprInput(value) ||
    isValueCallInput(value)
  );
};

const isValueCallInput = (value: unknown): value is ValueCallInput => hasType(value, "call");
const isScalarBinaryExprInput = (value: unknown): value is ScalarBinaryExprInput =>
  hasType(value, "add") || hasType(value, "sub") || hasType(value, "mul") || hasType(value, "div");
const isIsKeyDownExprInput = (value: unknown): value is IsKeyDownExprInput =>
  hasType(value, "is-key-down");
const isBooleanNotExprInput = (value: unknown): value is BooleanNotExprInput =>
  hasType(value, "not");
const isScalarComparisonExprInput = (value: unknown): value is ScalarComparisonExprInput =>
  hasType(value, "eq") ||
  hasType(value, "ne") ||
  hasType(value, "gt") ||
  hasType(value, "gte") ||
  hasType(value, "lt") ||
  hasType(value, "lte");
const isStringConcatExprInput = (value: unknown): value is StringConcatExprInput =>
  hasType(value, "concat");
const isStringIfExprInput = (value: unknown): value is StringIfExprInput => hasType(value, "if");
const isStringFixedExprInput = (value: unknown): value is StringFixedExprInput =>
  hasType(value, "fixed");
const isVec2ConstructorExprInput = (value: unknown): value is Vec2ConstructorExprInput =>
  hasType(value, "vec2");
const isUnitVec2ExprInput = (value: unknown): value is UnitVec2ExprInput => hasType(value, "unit");
const isScaleVec2ExprInput = (value: unknown): value is ScaleVec2ExprInput =>
  hasType(value, "scale");
