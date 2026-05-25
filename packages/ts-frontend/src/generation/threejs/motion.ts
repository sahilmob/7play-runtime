import type { LoweredEntityModel, LoweredExpression, LoweredStatement } from "@/lowered-model";

import type { GeneratorNames, LocalBinding } from "./shared";
import { emitExpression, emitVectorAxisExpression } from "./expressions";

type MotionStatement = Extract<LoweredStatement, { kind: "helper-call" }>;
type MoveByStatement = MotionStatement & { helper: "moveBy" };
type RotateByStatement = MotionStatement & { helper: "rotateBy" };

export function emitMotionStatements(
  binding: string,
  statements: LoweredStatement[],
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
): string {
  const linear = statements.filter(
    (statement): statement is MoveByStatement =>
      statement.kind === "helper-call" && statement.helper === "moveBy",
  );
  const angular = statements.filter(
    (statement): statement is RotateByStatement =>
      statement.kind === "helper-call" && statement.helper === "rotateBy",
  );

  const lines: string[] = [];
  const linearPerFrame = linear.filter(
    (statement) => classifyMotionValue(statement.helper, statement.args[0]) === "perFrame",
  );
  const linearDelta = linear.filter(
    (statement) => classifyMotionValue(statement.helper, statement.args[0]) === "delta",
  );
  const angularPerFrame = angular.filter(
    (statement) => classifyMotionValue(statement.helper, statement.args[0]) === "perFrame",
  );
  const angularDelta = angular.filter(
    (statement) => classifyMotionValue(statement.helper, statement.args[0]) === "delta",
  );

  if (linearPerFrame.length > 0) {
    lines.push(`addComponent(world, LinearMotion, ${binding});`);
    lines.push(
      ...emitMotionAxisAssignments(
        "LinearMotion",
        binding,
        "moveBy",
        linearPerFrame,
        entity,
        bindingMap,
        names,
        {
          stripDelta: false,
        },
      ),
    );
  }
  if (linearDelta.length > 0) {
    lines.push(`addComponent(world, LinearVelocity, ${binding});`);
    lines.push(
      ...emitMotionAxisAssignments(
        "LinearVelocity",
        binding,
        "moveBy",
        linearDelta,
        entity,
        bindingMap,
        names,
        {
          stripDelta: true,
        },
      ),
    );
  }
  if (angularPerFrame.length > 0) {
    lines.push(`addComponent(world, AngularMotion, ${binding});`);
    lines.push(
      ...emitMotionAxisAssignments(
        "AngularMotion",
        binding,
        "rotateBy",
        angularPerFrame,
        entity,
        bindingMap,
        names,
        {
          stripDelta: false,
        },
      ),
    );
  }
  if (angularDelta.length > 0) {
    lines.push(`addComponent(world, AngularVelocity, ${binding});`);
    lines.push(
      ...emitMotionAxisAssignments(
        "AngularVelocity",
        binding,
        "rotateBy",
        angularDelta,
        entity,
        bindingMap,
        names,
        {
          stripDelta: true,
        },
      ),
    );
  }

  return lines.join("\n");
}

function emitMotionAxisAssignments(
  store: "LinearMotion" | "LinearVelocity" | "AngularMotion" | "AngularVelocity",
  binding: string,
  helper: "moveBy" | "rotateBy",
  statements: MotionStatement[],
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  options: {
    stripDelta: boolean;
  },
): string[] {
  return (["x", "y", "z"] as const).map((axis, index) => {
    const terms = statements.map((statement) =>
      emitStaticMotionAxis(
        helper,
        statement.args[0],
        index,
        entity,
        binding,
        bindingMap,
        names,
        options,
        new Map(),
      ),
    );
    return `${store}.${axis}[${binding}] = ${terms.join(" + ")};`;
  });
}

export function emitStaticMotionAxis(
  helper: "moveBy" | "rotateBy",
  expression: LoweredExpression | undefined,
  axisIndex: number,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
  options: {
    stripDelta: boolean;
  },
  locals: Map<string, LocalBinding>,
  selfStoreBinding = binding,
): string {
  if (helper === "rotateBy") {
    const rotationAxisIndex =
      names.spatialProfile.rotationAxis === "x"
        ? 0
        : names.spatialProfile.rotationAxis === "y"
          ? 1
          : 2;
    if (axisIndex !== rotationAxisIndex || !expression) {
      return "0";
    }

    const emitted = emitExpression(
      expression,
      entity,
      binding,
      bindingMap,
      names,
      locals,
      selfStoreBinding,
    );
    return options.stripDelta ? stripDeltaFactor(emitted) : emitted;
  }

  if (!expression || expression.kind !== "vector-constructor") {
    return "0";
  }

  const emitted = emitVectorAxisExpression(
    expression,
    axisIndex === 0 ? "x" : axisIndex === 1 ? "y" : "z",
    entity,
    binding,
    bindingMap,
    names,
    new Map(),
    selfStoreBinding,
  );
  return options.stripDelta ? stripDeltaFactor(emitted) : emitted;
}

export function emitMoveLike(
  store: "Position" | "Rotation",
  operator: "=" | "+=",
  vector: LoweredExpression | undefined,
  entity: LoweredEntityModel,
  binding: string,
  bindingMap: Map<string, string>,
  locals: Map<string, LocalBinding>,
  names: GeneratorNames,
  selfStoreBinding = binding,
): string {
  if (!vector) {
    return "";
  }

  if (store === "Rotation") {
    const amount = emitExpression(
      vector,
      entity,
      binding,
      bindingMap,
      names,
      locals,
      selfStoreBinding,
    );
    const rotationAxis = names.spatialProfile.rotationAxis;
    return [
      `${store}.x[${binding}] ${operator} ${rotationAxis === "x" ? amount : "0"};`,
      `${store}.y[${binding}] ${operator} ${rotationAxis === "y" ? amount : "0"};`,
      `${store}.z[${binding}] ${operator} ${rotationAxis === "z" ? amount : "0"};`,
    ].join("\n");
  }

  const x = emitVectorAxisExpression(
    vector,
    "x",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const y = emitVectorAxisExpression(
    vector,
    "y",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  const z = emitVectorAxisExpression(
    vector,
    "z",
    entity,
    binding,
    bindingMap,
    names,
    locals,
    selfStoreBinding,
  );
  return [
    `${store}.x[${binding}] ${operator} ${x};`,
    `${store}.y[${binding}] ${operator} ${y};`,
    `${store}.z[${binding}] ${operator} ${z};`,
  ].join("\n");
}

export function collectStaticMotionStatements(entity: LoweredEntityModel): LoweredStatement[] {
  const lines: LoweredStatement[] = [];
  const visit = (statements: LoweredStatement[]) => {
    for (const statement of statements) {
      if (isStaticMotionStatement(statement)) {
        lines.push(statement);
      } else if (statement.kind === "if") {
        visit(statement.thenBody);
        visit(statement.elseBody ?? []);
      } else if (statement.kind === "for" || statement.kind === "for-of") {
        visit(statement.body);
      }
    }
  };

  for (const system of entity.systems) {
    visit(system.body);
  }

  for (const event of entity.events) {
    if (event.kind === "update") {
      visit(event.body);
    }
  }

  return lines;
}

export function stripStaticMotionStatements(statements: LoweredStatement[]): LoweredStatement[] {
  return statements.filter((statement) => !isStaticMotionStatement(statement));
}

export function isStaticMotionStatement(statement: LoweredStatement): boolean {
  if (
    statement.kind !== "helper-call" ||
    (statement.helper !== "moveBy" && statement.helper !== "rotateBy")
  ) {
    return false;
  }

  return classifyMotionValue(statement.helper, statement.args[0]) !== undefined;
}

function classifyMotionValue(
  helper: "moveBy" | "rotateBy",
  expression: LoweredExpression | undefined,
): "perFrame" | "delta" | undefined {
  if (helper === "rotateBy") {
    return expression ? classifyMotionScalarExpression(expression) : undefined;
  }

  if (!expression || expression.kind !== "vector-constructor") {
    return undefined;
  }

  const classifications = expression.args.map(classifyMotionScalarExpression);
  if (classifications.some((value) => value === undefined)) {
    return undefined;
  }
  if (classifications.some((value) => value === "delta")) {
    return "delta";
  }
  return "perFrame";
}

function classifyMotionScalarExpression(
  expression: LoweredExpression,
): "perFrame" | "delta" | undefined {
  switch (expression.kind) {
    case "number-literal":
      return "perFrame";
    case "delta-time":
      return "delta";
    case "unary":
      return expression.operator === "-"
        ? classifyMotionScalarExpression(expression.operand)
        : undefined;
    case "binary":
      return classifyMotionBinaryExpression(expression);
    default:
      return undefined;
  }
}

function classifyMotionBinaryExpression(
  expression: Extract<LoweredExpression, { kind: "binary" }>,
): "perFrame" | "delta" | undefined {
  const left = classifyMotionScalarExpression(expression.left);
  const right = classifyMotionScalarExpression(expression.right);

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
    if (left === "delta" && right === "delta") {
      return undefined;
    }
    if (left === "delta" || right === "delta") {
      return "delta";
    }
    return "perFrame";
  }

  if (
    expression.operator === "**" ||
    expression.operator === "<<" ||
    expression.operator === ">>" ||
    expression.operator === ">>>"
  ) {
    return left && right && left !== "delta" && right !== "delta" ? "perFrame" : undefined;
  }

  return undefined;
}

function stripDeltaFactor(expression: string): string {
  return expression
    .replace(/__runtime\.world\.time\.delta \* /g, "")
    .replace(/ \* __runtime\.world\.time\.delta/g, "");
}
