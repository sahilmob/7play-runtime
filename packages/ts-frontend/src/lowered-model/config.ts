import { Node, SyntaxKind, type Expression, type ObjectLiteralExpression } from "ts-morph";

import type { SemanticProgramModel } from "@/semantic-model";

import { lowerExpression } from "./expressions";
import type { LoweringNames } from "./shared";
import type { LoweredRuntimeConfig, LoweredTutorial } from "./types";

export function lowerTutorials(program: SemanticProgramModel): LoweredTutorial[] {
  const initializer = program.tutorials?.getInitializer();
  if (!initializer || !Node.isArrayLiteralExpression(initializer)) {
    return [];
  }

  return initializer
    .getElements()
    .filter(Node.isObjectLiteralExpression)
    .map((tutorial, index) => lowerTutorial(tutorial, index))
    .filter((tutorial): tutorial is LoweredTutorial => tutorial !== undefined);
}

function lowerTutorial(
  tutorial: ObjectLiteralExpression,
  index: number,
): LoweredTutorial | undefined {
  const lowered: LoweredTutorial = {
    name: `tutorial_${index}`,
  };

  for (const property of tutorial.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const value = property.getInitializer();
    if (!value) {
      continue;
    }

    switch (property.getName()) {
      case "name": {
        const name = getStaticStringValue(value);
        if (name !== undefined) {
          lowered.name = name;
        }
        break;
      }
      case "target": {
        const target =
          getStaticStringValue(value) ?? (Node.isIdentifier(value) ? value.getText() : undefined);
        if (target !== undefined) {
          lowered.target = target;
        }
        break;
      }
      case "sprite": {
        const sprite = getStaticStringValue(value);
        if (sprite !== undefined) {
          lowered.sprite = sprite;
        }
        break;
      }
      case "frameWidth":
      case "frameHeight":
      case "speed":
      case "initialDelay":
      case "repeatDelay":
      case "delay": {
        const numericValue = getStaticNumberValue(value);
        if (numericValue === undefined) {
          break;
        }
        switch (property.getName()) {
          case "frameWidth":
            lowered.frameWidth = numericValue;
            break;
          case "frameHeight":
            lowered.frameHeight = numericValue;
            break;
          case "speed":
            lowered.speed = numericValue;
            break;
          case "initialDelay":
            lowered.initialDelay = numericValue;
            break;
          case "repeatDelay":
            lowered.repeatDelay = numericValue;
            break;
          case "delay":
            lowered.delay = numericValue;
            break;
        }
        break;
      }
      case "anchorJoystick":
      case "visible": {
        const booleanValue = getStaticBooleanValue(value);
        if (booleanValue === undefined) {
          break;
        }
        if (property.getName() === "anchorJoystick") {
          lowered.anchorJoystick = booleanValue;
        } else {
          lowered.visible = booleanValue;
        }
        break;
      }
    }
  }

  return lowered.sprite ? lowered : undefined;
}

export function lowerRuntimeConfig(
  program: SemanticProgramModel,
  names: LoweringNames,
): LoweredRuntimeConfig | undefined {
  const initializer = program.config;
  if (!initializer || !Node.isObjectLiteralExpression(initializer)) {
    return undefined;
  }

  const lowered: LoweredRuntimeConfig = {};

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const value = property.getInitializer();
    if (!value) {
      continue;
    }

    switch (property.getName()) {
      case "background":
        lowered.background = lowerExpression(value, program.root, names);
        break;
      case "space":
        lowered.space = lowerExpression(value, program.root, names);
        break;
      case "debug":
        lowered.debug = lowerRuntimeDebugConfig(value);
        break;
      case "camera":
        lowered.camera = lowerRuntimeCameraConfig(value);
        break;
      case "hud":
        lowered.hud = lowerRuntimeHudConfig(value);
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function lowerRuntimeDebugConfig(
  expression: Expression,
): LoweredRuntimeConfig["debug"] | undefined {
  if (!Node.isObjectLiteralExpression(expression)) {
    return undefined;
  }

  const lowered: NonNullable<LoweredRuntimeConfig["debug"]> = {};
  for (const property of expression.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const value = property.getInitializer();
    if (!value) {
      continue;
    }
    const booleanValue = getStaticBooleanValue(value);
    if (booleanValue === undefined) {
      continue;
    }
    switch (property.getName()) {
      case "overlaps":
        lowered.overlaps = booleanValue;
        break;
      case "overlapsVerbose":
        lowered.overlapsVerbose = booleanValue;
        break;
      case "inspector":
        lowered.inspector = booleanValue;
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function lowerRuntimeCameraConfig(
  expression: Expression,
): LoweredRuntimeConfig["camera"] | undefined {
  if (!Node.isObjectLiteralExpression(expression)) {
    return undefined;
  }

  const lowered: NonNullable<LoweredRuntimeConfig["camera"]> = {};
  for (const property of expression.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const value = property.getInitializer();
    if (!value) {
      continue;
    }
    switch (property.getName()) {
      case "target":
        lowered.target =
          getStaticStringValue(value) ?? (Node.isIdentifier(value) ? value.getText() : undefined);
        break;
      case "minX":
        lowered.minX = getStaticNumberValue(value);
        break;
      case "maxX":
        lowered.maxX = getStaticNumberValue(value);
        break;
      case "minY":
        lowered.minY = getStaticNumberValue(value);
        break;
      case "maxY":
        lowered.maxY = getStaticNumberValue(value);
        break;
      case "minZ":
        lowered.minZ = getStaticNumberValue(value);
        break;
      case "maxZ":
        lowered.maxZ = getStaticNumberValue(value);
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function lowerRuntimeHudConfig(expression: Expression): LoweredRuntimeConfig["hud"] | undefined {
  if (!Node.isObjectLiteralExpression(expression)) {
    return undefined;
  }

  const lowered: NonNullable<LoweredRuntimeConfig["hud"]> = {};
  for (const property of expression.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const value = property.getInitializer();
    if (!value) {
      continue;
    }
    switch (property.getName()) {
      case "joystick":
        lowered.joystick = lowerRuntimeHudJoystickConfig(value);
        break;
      case "tutorial":
        lowered.tutorial = lowerRuntimeHudTutorialConfig(value);
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function lowerRuntimeHudJoystickConfig(
  expression: Expression,
): NonNullable<LoweredRuntimeConfig["hud"]>["joystick"] | undefined {
  if (!Node.isObjectLiteralExpression(expression)) {
    return undefined;
  }

  const lowered: NonNullable<NonNullable<LoweredRuntimeConfig["hud"]>["joystick"]> = {};
  for (const property of expression.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const value = property.getInitializer();
    if (!value) {
      continue;
    }
    switch (property.getName()) {
      case "base":
        lowered.base = getStaticStringValue(value);
        break;
      case "thumb":
        lowered.thumb = getStaticStringValue(value);
        break;
      case "size":
        lowered.size = getStaticNumberValue(value);
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function lowerRuntimeHudTutorialConfig(
  expression: Expression,
): NonNullable<LoweredRuntimeConfig["hud"]>["tutorial"] | undefined {
  if (!Node.isObjectLiteralExpression(expression)) {
    return undefined;
  }

  const lowered: NonNullable<NonNullable<LoweredRuntimeConfig["hud"]>["tutorial"]> = {};
  for (const property of expression.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }
    const value = property.getInitializer();
    if (!value) {
      continue;
    }
    switch (property.getName()) {
      case "sprite":
        lowered.sprite = getStaticStringValue(value);
        break;
      case "frameWidth":
        lowered.frameWidth = getStaticNumberValue(value);
        break;
      case "frameHeight":
        lowered.frameHeight = getStaticNumberValue(value);
        break;
      case "speed":
        lowered.speed = getStaticNumberValue(value);
        break;
      case "initialDelay":
        lowered.initialDelay = getStaticNumberValue(value);
        break;
      case "repeatDelay":
        lowered.repeatDelay = getStaticNumberValue(value);
        break;
      case "delay":
        lowered.delay = getStaticNumberValue(value);
        break;
    }
  }

  return Object.keys(lowered).length > 0 ? lowered : undefined;
}

function getStaticStringValue(expression: Expression): string | undefined {
  if (Node.isStringLiteral(expression) || Node.isNoSubstitutionTemplateLiteral(expression)) {
    return expression.getLiteralText();
  }
  return undefined;
}

function getStaticBooleanValue(expression: Expression): boolean | undefined {
  if (expression.getKind() === SyntaxKind.TrueKeyword) {
    return true;
  }
  if (expression.getKind() === SyntaxKind.FalseKeyword) {
    return false;
  }
  return undefined;
}

function getStaticNumberValue(expression: Expression): number | undefined {
  if (Node.isNumericLiteral(expression)) {
    return Number(expression.getText());
  }
  if (
    Node.isPrefixUnaryExpression(expression) &&
    expression.getOperatorToken() === SyntaxKind.MinusToken &&
    Node.isNumericLiteral(expression.getOperand())
  ) {
    return -Number(expression.getOperand().getText());
  }
  return undefined;
}
