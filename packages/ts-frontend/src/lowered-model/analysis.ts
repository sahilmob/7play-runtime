import type { SemanticProgramModel } from "@/semantic-model";

import type {
  LoweredEntityModel,
  LoweredExpression,
  LoweredProgramFeatures,
  LoweredStatement,
  LoweredSystemModel,
} from "./types";

export function collectProgramFeatures(
  root: LoweredEntityModel,
  prefabs: Map<string, LoweredEntityModel>,
  program: SemanticProgramModel,
): LoweredProgramFeatures {
  const features: LoweredProgramFeatures = {
    animation: false,
    drag: false,
    fsm: false,
    joystick: false,
    model: program.models.size > 0,
    motion: false,
    observation: false,
    pointer: false,
    pipe: false,
    pathFollow: false,
    raycast: false,
    repeatedRender: false,
    sound: program.sounds.size > 0,
    sprite: false,
    tint: false,
    transformWrites: false,
    touch: false,
    overlap: false,
  };

  const visit = (entity: LoweredEntityModel) => {
    features.animation ||= entity.features.interactions.animation;
    features.drag ||= entity.features.interactions.dragSource;
    features.fsm ||= !!entity.fsm;
    features.joystick ||= entity.features.interactions.joystick;
    features.model ||= entity.features.render.model;
    features.motion ||= hasStaticMotionStatements(entity);
    features.observation ||= hasObserveStatements(entity);
    features.pointer ||= hasPointerObserveStatements(entity);
    features.pipe ||= hasPipeStatements(entity);
    features.pathFollow ||= entity.components.some((component) => component.kind === "pathFollow");
    features.raycast ||= entity.features.render.raycastable || hasRaycastStatements(entity);
    features.repeatedRender ||=
      hasRenderStatements(entity.onStart) || hasRenderStatements(entity.onUpdate);
    features.sprite ||= entity.features.render.sprite;
    features.tint ||= entity.features.render.tint;
    features.transformWrites ||=
      entity.features.interactions.dragSource ||
      entity.features.interactions.joystick ||
      entity.components.some((component) => component.kind === "pathFollow") ||
      hasTransformWriteStatements(entity);
    features.overlap ||= hasOverlapChecks(entity);

    for (const child of entity.children.values()) {
      visit(child);
    }
    for (const collection of entity.collections.values()) {
      visit(collection.item);
    }
  };

  visit(root);
  for (const prefab of prefabs.values()) {
    visit(prefab);
  }

  return features;
}

function hasPointerObserveStatements(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasPointerObserveStatementsInBody(system.body)) ||
    entity.onUpdate.some((system) => hasPointerObserveStatementsInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasPointerObserveStatementsInBody(body))
  );
}

function hasPointerObserveStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (
      statement.kind === "observe" &&
      statement.source.kind === "helper-call" &&
      (statement.source.helper === "fromEvent" || statement.source.helper === "hitsPointer")
    ) {
      return true;
    }
    if (statement.kind === "expression") {
      return hasPointerExpression(statement.expression);
    }
    if (statement.kind === "const") {
      return hasPointerExpression(statement.initializer);
    }
    if (statement.kind === "state-assignment") {
      return hasPointerExpression(statement.value);
    }
    if (statement.kind === "if") {
      return (
        hasPointerExpression(statement.condition) ||
        hasPointerObserveStatementsInBody(statement.thenBody) ||
        hasPointerObserveStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasPointerObserveStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasPointerExpression(expression: LoweredExpression): boolean {
  if (expression.kind === "helper-call") {
    if (expression.helper === "fromEvent" || expression.helper === "hitsPointer") {
      return true;
    }
    return expression.args.some((arg) => hasPointerExpression(arg));
  }
  if (expression.kind === "binary") {
    return hasPointerExpression(expression.left) || hasPointerExpression(expression.right);
  }
  if (expression.kind === "unary") {
    return hasPointerExpression(expression.operand);
  }
  if (expression.kind === "conditional") {
    return (
      hasPointerExpression(expression.condition) ||
      hasPointerExpression(expression.whenTrue) ||
      hasPointerExpression(expression.whenFalse)
    );
  }
  if (expression.kind === "array-literal") {
    return expression.items.some((item) => hasPointerExpression(item));
  }
  if (expression.kind === "vector-constructor") {
    return expression.args.some((arg) => hasPointerExpression(arg));
  }
  if (expression.kind === "property-access") {
    return hasPointerExpression(expression.target);
  }
  if (expression.kind === "element-access") {
    return hasPointerExpression(expression.target) || hasPointerExpression(expression.index);
  }
  if (expression.kind === "object-literal") {
    return expression.entries.some((entry) => hasPointerExpression(entry.value));
  }
  return false;
}

function hasPipeStatements(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasPipeStatementsInBody(system.body)) ||
    entity.onUpdate.some((system) => hasPipeStatementsInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasPipeStatementsInBody(body))
  );
}

function hasObserveStatements(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasObserveStatementsInBody(system.body)) ||
    entity.onUpdate.some((system) => hasObserveStatementsInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasObserveStatementsInBody(body))
  );
}

function hasObserveStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "observe") {
      return true;
    }
    if (statement.kind === "if") {
      return (
        hasObserveStatementsInBody(statement.thenBody) ||
        hasObserveStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasObserveStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasStaticMotionStatements(entity: LoweredEntityModel): boolean {
  return [...entity.onStart, ...entity.onUpdate].some((system) =>
    system.body.some(isStaticMotionStatement),
  );
}

function hasRenderStatements(systems: LoweredSystemModel[]): boolean {
  return systems.some((system) => hasRenderStatementsInBody(system.body));
}

function hasRenderStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "helper-call") {
      return statement.helper === "render";
    }
    if (statement.kind === "if") {
      return (
        hasRenderStatementsInBody(statement.thenBody) ||
        hasRenderStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasRenderStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasOverlapChecks(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasOverlapChecksInBody(system.body)) ||
    entity.onUpdate.some((system) => hasOverlapChecksInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasOverlapChecksInBody(body))
  );
}

function hasTransformWriteStatements(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasTransformWriteStatementsInBody(system.body)) ||
    entity.onUpdate.some((system) => hasTransformWriteStatementsInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasTransformWriteStatementsInBody(body))
  );
}

function hasTransformWriteStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "helper-call") {
      return (
        statement.helper === "moveBy" ||
        statement.helper === "moveTo" ||
        statement.helper === "rotateBy" ||
        statement.helper === "rotateTo"
      );
    }
    if (statement.kind === "if") {
      return (
        hasTransformWriteStatementsInBody(statement.thenBody) ||
        hasTransformWriteStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasTransformWriteStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasPipeStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "observe") {
      return (
        hasPipeStatementsInBody(statement.callback.body) || hasPipeExpression(statement.source)
      );
    }
    if (statement.kind === "helper-call") {
      return statement.helper === "pipe";
    }
    if (statement.kind === "expression") {
      return hasPipeExpression(statement.expression);
    }
    if (statement.kind === "const") {
      return hasPipeExpression(statement.initializer);
    }
    if (statement.kind === "state-assignment") {
      return hasPipeExpression(statement.value);
    }
    if (statement.kind === "if") {
      return (
        hasPipeExpression(statement.condition) ||
        hasPipeStatementsInBody(statement.thenBody) ||
        hasPipeStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasPipeStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasRaycastStatements(entity: LoweredEntityModel): boolean {
  return (
    entity.onStart.some((system) => hasRaycastStatementsInBody(system.body)) ||
    entity.onUpdate.some((system) => hasRaycastStatementsInBody(system.body)) ||
    collectFsmBodies(entity).some((body) => hasRaycastStatementsInBody(body))
  );
}

function collectFsmBodies(entity: LoweredEntityModel): LoweredStatement[][] {
  if (!entity.fsm) {
    return [];
  }
  return [
    ...entity.fsm.onEnter.map((handler) => handler.body),
    ...entity.fsm.onExit.map((handler) => handler.body),
    ...entity.fsm.onUpdate.map((handler) => handler.body),
  ];
}

function hasRaycastStatementsInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "observe") {
      return hasRaycastExpression(statement.source);
    }
    if (statement.kind === "helper-call") {
      return statement.helper === "raycast";
    }
    if (statement.kind === "expression") {
      return hasRaycastExpression(statement.expression);
    }
    if (statement.kind === "const") {
      return hasRaycastExpression(statement.initializer);
    }
    if (statement.kind === "state-assignment") {
      return hasRaycastExpression(statement.value);
    }
    if (statement.kind === "if") {
      return (
        hasRaycastExpression(statement.condition) ||
        hasRaycastStatementsInBody(statement.thenBody) ||
        hasRaycastStatementsInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasRaycastStatementsInBody(statement.body);
    }
    return false;
  });
}

function hasRaycastExpression(expression: LoweredExpression): boolean {
  switch (expression.kind) {
    case "helper-call":
      return (
        expression.helper === "raycast" || expression.args.some((arg) => hasRaycastExpression(arg))
      );
    case "property-access":
      return hasRaycastExpression(expression.target);
    case "unary":
      return hasRaycastExpression(expression.operand);
    case "binary":
      return hasRaycastExpression(expression.left) || hasRaycastExpression(expression.right);
    case "conditional":
      return (
        hasRaycastExpression(expression.condition) ||
        hasRaycastExpression(expression.whenTrue) ||
        hasRaycastExpression(expression.whenFalse)
      );
    case "vector-constructor":
      return expression.args.some((arg) => hasRaycastExpression(arg));
    case "array-literal":
      return expression.items.some((item) => hasRaycastExpression(item));
    case "element-access":
      return hasRaycastExpression(expression.target) || hasRaycastExpression(expression.index);
    case "object-literal":
      return expression.entries.some((entry) => hasRaycastExpression(entry.value));
    default:
      return false;
  }
}

function hasPipeExpression(expression: LoweredExpression): boolean {
  switch (expression.kind) {
    case "helper-call":
      return expression.helper === "pipe" || expression.args.some((arg) => hasPipeExpression(arg));
    case "pipe-filter":
      return hasPipeExpression(expression.predicate);
    case "source-map":
      return hasPipeExpression(expression.expression);
    case "property-access":
      return hasPipeExpression(expression.target);
    case "unary":
      return hasPipeExpression(expression.operand);
    case "binary":
      return hasPipeExpression(expression.left) || hasPipeExpression(expression.right);
    case "conditional":
      return (
        hasPipeExpression(expression.condition) ||
        hasPipeExpression(expression.whenTrue) ||
        hasPipeExpression(expression.whenFalse)
      );
    case "vector-constructor":
      return expression.args.some((arg) => hasPipeExpression(arg));
    case "array-literal":
      return expression.items.some((item) => hasPipeExpression(item));
    case "element-access":
      return hasPipeExpression(expression.target) || hasPipeExpression(expression.index);
    case "object-literal":
      return expression.entries.some((entry) => hasPipeExpression(entry.value));
    default:
      return false;
  }
}

function hasOverlapChecksInBody(statements: LoweredStatement[]): boolean {
  return statements.some((statement) => {
    if (statement.kind === "observe") {
      return hasOverlapExpression(statement.source);
    }
    if (statement.kind === "helper-call") {
      return statement.helper === "isOverlapping" || statement.helper === "overlap";
    }
    if (statement.kind === "expression") {
      return hasOverlapExpression(statement.expression);
    }
    if (statement.kind === "const") {
      return hasOverlapExpression(statement.initializer);
    }
    if (statement.kind === "state-assignment") {
      return hasOverlapExpression(statement.value);
    }
    if (statement.kind === "if") {
      return (
        hasOverlapExpression(statement.condition) ||
        hasOverlapChecksInBody(statement.thenBody) ||
        hasOverlapChecksInBody(statement.elseBody ?? [])
      );
    }
    if (statement.kind === "for" || statement.kind === "for-of") {
      return hasOverlapChecksInBody(statement.body);
    }
    return false;
  });
}

function hasOverlapExpression(expression: LoweredExpression): boolean {
  switch (expression.kind) {
    case "helper-call":
      return (
        expression.helper === "isOverlapping" ||
        expression.helper === "overlap" ||
        expression.helper === "overlapChanges" ||
        expression.args.some((arg) => hasOverlapExpression(arg))
      );
    case "property-access":
      return hasOverlapExpression(expression.target);
    case "unary":
      return hasOverlapExpression(expression.operand);
    case "binary":
      return hasOverlapExpression(expression.left) || hasOverlapExpression(expression.right);
    case "conditional":
      return (
        hasOverlapExpression(expression.condition) ||
        hasOverlapExpression(expression.whenTrue) ||
        hasOverlapExpression(expression.whenFalse)
      );
    case "vector-constructor":
      return expression.args.some((arg) => hasOverlapExpression(arg));
    case "array-literal":
      return expression.items.some((item) => hasOverlapExpression(item));
    case "element-access":
      return hasOverlapExpression(expression.target) || hasOverlapExpression(expression.index);
    case "object-literal":
      return expression.entries.some((entry) => hasOverlapExpression(entry.value));
    default:
      return false;
  }
}

function isMotionStatement(
  statement: LoweredStatement,
): statement is Extract<LoweredStatement, { kind: "helper-call" }> {
  return (
    statement.kind === "helper-call" &&
    (statement.helper === "moveBy" ||
      statement.helper === "moveTo" ||
      statement.helper === "rotateBy")
  );
}

function isStaticMotionStatement(statement: LoweredStatement): boolean {
  if (!isMotionStatement(statement)) {
    return false;
  }

  return statement.helper === "rotateBy"
    ? isStaticScalarExpression(statement.args[0] ?? { kind: "raw", text: "undefined" })
    : isStaticMotionVector(statement.args[0]);
}

function isStaticMotionVector(expression: LoweredExpression | undefined): boolean {
  return classifyMotionVector(expression) !== undefined;
}

function isStaticScalarExpression(expression: LoweredExpression): boolean {
  return classifyLoweredMotionScalarExpression(expression) !== undefined;
}

function classifyMotionVector(
  expression: LoweredExpression | undefined,
): "perFrame" | "deltaScaled" | undefined {
  if (!expression || expression.kind !== "vector-constructor") {
    return undefined;
  }

  let sawDeltaScaled = false;
  for (const axis of expression.args) {
    const classification = classifyLoweredMotionScalarExpression(axis);
    if (!classification) {
      return undefined;
    }
    if (classification === "deltaScaled") {
      sawDeltaScaled = true;
    }
  }

  return sawDeltaScaled ? "deltaScaled" : "perFrame";
}

function classifyLoweredMotionScalarExpression(
  expression: LoweredExpression,
): "perFrame" | "deltaScaled" | undefined {
  switch (expression.kind) {
    case "number-literal":
      return "perFrame";
    case "delta-time":
      return "deltaScaled";
    case "unary":
      return expression.operator === "-"
        ? classifyLoweredMotionScalarExpression(expression.operand)
        : undefined;
    case "binary":
      return classifyLoweredMotionBinaryExpression(expression);
    default:
      return undefined;
  }
}

function classifyLoweredMotionBinaryExpression(
  expression: Extract<LoweredExpression, { kind: "binary" }>,
): "perFrame" | "deltaScaled" | undefined {
  const left = classifyLoweredMotionScalarExpression(expression.left);
  const right = classifyLoweredMotionScalarExpression(expression.right);

  if (expression.operator === "+" || expression.operator === "-") {
    if (!left || !right || left !== right) {
      return undefined;
    }
    return left;
  }

  if (expression.operator === "*" || expression.operator === "/" || expression.operator === "%") {
    if (!left || !right) {
      return undefined;
    }
    if (left === "deltaScaled" && right === "deltaScaled") {
      return undefined;
    }
    if (left === "deltaScaled" || right === "deltaScaled") {
      return "deltaScaled";
    }
    return "perFrame";
  }

  if (
    expression.operator === "**" ||
    expression.operator === "<<" ||
    expression.operator === ">>" ||
    expression.operator === ">>>"
  ) {
    return left && right && left !== "deltaScaled" && right !== "deltaScaled"
      ? "perFrame"
      : undefined;
  }

  return undefined;
}
