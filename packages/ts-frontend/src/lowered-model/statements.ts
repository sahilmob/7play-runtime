import {
  CallExpression,
  Node,
  SyntaxKind,
  type ArrowFunction,
  type Expression,
  type ForOfStatement,
  type ForStatement,
  type FunctionExpression,
  type MethodDeclaration,
  type Statement,
} from "ts-morph";
import { containsPipeCapture } from "@/lib/pipe-capture";

import type { SemanticEntityModel } from "@/semantic-model";

import { getStateAssignmentTarget, lowerExpression } from "./expressions";
import { DIRECT_PIPE_OPERATOR_HELPERS } from "./pipe";
import { extendLoweringNames, type LoweringNames } from "./shared";
import type { LoweredStatement } from "./types";

const LOWERED_ASSIGNMENT_OPERATORS = new Set<SyntaxKind>([
  SyntaxKind.EqualsToken,
  SyntaxKind.PlusEqualsToken,
  SyntaxKind.MinusEqualsToken,
  SyntaxKind.AsteriskEqualsToken,
  SyntaxKind.AsteriskAsteriskEqualsToken,
  SyntaxKind.SlashEqualsToken,
  SyntaxKind.PercentEqualsToken,
]);

export function lowerFunctionBody(
  fn: MethodDeclaration | FunctionExpression | ArrowFunction | undefined,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement[] {
  const body = fn?.getBody();
  if (!body) {
    return [];
  }

  if (Node.isBlock(body)) {
    return lowerStatements(body.getStatements(), entity, names);
  }

  if (Node.isExpression(body)) {
    const statement = lowerExpressionStatement(body, entity, names);
    return statement ? [statement] : [];
  }

  return [];
}

export function lowerStatementList(
  statements: Statement[],
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement[] {
  return lowerStatements(statements, entity, names);
}

function lowerStatements(
  statements: Statement[],
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement[] {
  const lowered: LoweredStatement[] = [];
  let scopedNames = names;

  for (const statement of statements) {
    const next = lowerStatement(statement, entity, scopedNames);
    if (!next) {
      continue;
    }
    if (Array.isArray(next)) {
      lowered.push(...next);
    } else {
      lowered.push(next);
    }
    if (Node.isVariableStatement(statement)) {
      scopedNames = extendLoweringNames(
        scopedNames,
        statement.getDeclarations().map((declaration) => declaration.getName()),
      );
    }
  }

  return lowered;
}

function lowerStatement(
  statement: Statement,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement | LoweredStatement[] | null {
  if (Node.isIfStatement(statement)) {
    return {
      kind: "if",
      condition: lowerExpression(statement.getExpression(), entity, names),
      thenBody: lowerNestedStatement(statement.getThenStatement(), entity, names),
      elseBody: statement.getElseStatement()
        ? lowerNestedStatement(statement.getElseStatement()!, entity, names)
        : undefined,
    };
  }

  if (Node.isForStatement(statement)) {
    return lowerForStatement(statement, entity, names);
  }

  if (Node.isForOfStatement(statement)) {
    return lowerForOfStatement(statement, entity, names);
  }

  if (Node.isVariableStatement(statement)) {
    const declarations: LoweredStatement[] = [];
    for (const declaration of statement.getDeclarations()) {
      const initializer = declaration.getInitializer();
      if (!initializer) {
        continue;
      }

      declarations.push({
        kind: "const",
        name: declaration.getName(),
        initializer: lowerExpression(initializer, entity, names),
      });
    }
    return declarations;
  }

  if (Node.isExpressionStatement(statement)) {
    return lowerExpressionStatement(statement.getExpression(), entity, names);
  }

  return null;
}

function lowerForStatement(
  statement: ForStatement,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement {
  const initializer = statement.getInitializer();
  const initializerDeclarations =
    initializer && Node.isVariableDeclarationList(initializer)
      ? initializer.getDeclarations().map((declaration) => ({
          name: declaration.getName(),
          initializer: declaration.getInitializer()
            ? lowerExpression(declaration.getInitializerOrThrow(), entity, names)
            : undefined,
        }))
      : undefined;
  const loopNames = initializerDeclarations
    ? extendLoweringNames(
        names,
        initializerDeclarations.map((declaration) => declaration.name),
      )
    : names;

  return {
    kind: "for",
    initializerDeclarations,
    initializerText:
      initializer && !Node.isVariableDeclarationList(initializer)
        ? initializer.getText()
        : undefined,
    condition: statement.getCondition()
      ? lowerExpression(statement.getConditionOrThrow(), entity, loopNames)
      : undefined,
    incrementorText: statement.getIncrementor()?.getText(),
    body: lowerNestedStatement(statement.getStatement(), entity, loopNames),
  };
}

function lowerForOfStatement(
  statement: ForOfStatement,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement | null {
  const initializer = statement.getInitializer();
  if (!Node.isVariableDeclarationList(initializer)) {
    return null;
  }

  const [declaration] = initializer.getDeclarations();
  if (!declaration) {
    return null;
  }

  const loopNames = extendLoweringNames(names, [declaration.getName()]);

  return {
    kind: "for-of",
    itemName: declaration.getName(),
    iterable: lowerExpression(statement.getExpression(), entity, names),
    body: lowerNestedStatement(statement.getStatement(), entity, loopNames),
  };
}

function lowerNestedStatement(
  statement: Statement,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement[] {
  if (Node.isBlock(statement)) {
    return lowerStatements(statement.getStatements(), entity, names);
  }

  const lowered = lowerStatement(statement, entity, names);
  if (!lowered) {
    return [];
  }

  return Array.isArray(lowered) ? lowered : [lowered];
}

function lowerExpressionStatement(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement | null {
  if (
    Node.isBinaryExpression(expression) &&
    LOWERED_ASSIGNMENT_OPERATORS.has(expression.getOperatorToken().getKind())
  ) {
    const target = getStateAssignmentTarget(expression.getLeft(), entity, names);
    if (!target) {
      return {
        kind: "expression",
        expression: lowerExpression(expression, entity, names),
      };
    }

    return {
      kind: "state-assignment",
      storeKind: target.storeKind,
      entityName: target.entityName,
      stateKey: target.stateKey,
      category: target.category,
      target: target.target,
      operator: expression.getOperatorToken().getText(),
      value: lowerExpression(expression.getRight(), entity, names),
    };
  }

  if (Node.isCallExpression(expression) && Node.isIdentifier(expression.getExpression())) {
    const helper = expression.getExpression().getText();
    if (helper === "observe") {
      return lowerObserveStatement(expression, entity, names);
    }
    if (helper === "pipe") {
      return {
        kind: "helper-call",
        helper,
        args: expression
          .getArguments()
          .flatMap((arg) => lowerPipeStatementArgument(arg, entity, names)),
      };
    }
    return {
      kind: "helper-call",
      helper,
      args: expression
        .getArguments()
        .filter(Node.isExpression)
        .map((arg) => lowerExpression(arg, entity, names)),
    };
  }

  return {
    kind: "expression",
    expression: lowerExpression(expression, entity, names),
  };
}

function lowerObserveStatement(
  expression: CallExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement | null {
  const args = expression.getArguments();
  const source = args[0];
  const callback = args[1];
  if (
    !source ||
    !Node.isExpression(source) ||
    !callback ||
    (!Node.isArrowFunction(callback) && !Node.isFunctionExpression(callback))
  ) {
    return null;
  }

  const paramName = callback.getParameters()[0]?.getName() ?? "value";
  return {
    kind: "observe",
    source: lowerExpression(source, entity, names),
    callback: {
      kind: "observe-callback",
      paramName,
      body: lowerFunctionBody(callback, entity, extendLoweringNames(names, [paramName])),
    },
  };
}

function lowerPipeStatementArgument(
  arg: Node,
  entity: SemanticEntityModel,
  names: LoweringNames,
): import("./types").LoweredExpression[] {
  if (Node.isArrowFunction(arg) || Node.isFunctionExpression(arg)) {
    return [
      {
        kind: "pipe-step",
        paramName: arg.getParameters()[0]?.getName() ?? "value",
        body: lowerFunctionBody(
          arg,
          entity,
          extendLoweringNames(names, [arg.getParameters()[0]?.getName() ?? "value"]),
        ),
      },
    ];
  }
  if (
    Node.isCallExpression(arg) &&
    Node.isIdentifier(arg.getExpression()) &&
    arg.getExpression().getText() === "filter"
  ) {
    const [predicateArg] = arg.getArguments();
    if (
      predicateArg &&
      (Node.isArrowFunction(predicateArg) || Node.isFunctionExpression(predicateArg))
    ) {
      const paramName = predicateArg.getParameters()[0]?.getName() ?? "value";
      const scopedNames = extendLoweringNames(names, [paramName]);
      const body = predicateArg.getBody();
      return [
        {
          kind: "pipe-filter",
          paramName,
          predicate:
            body && Node.isExpression(body)
              ? lowerExpression(body, entity, scopedNames)
              : ({ kind: "raw", text: "false" } satisfies import("./types").LoweredExpression),
        },
      ];
    }
  }
  if (
    Node.isCallExpression(arg) &&
    Node.isIdentifier(arg.getExpression()) &&
    DIRECT_PIPE_OPERATOR_HELPERS.has(arg.getExpression().getText())
  ) {
    return [lowerExpression(arg, entity, names)];
  }
  if (
    Node.isCallExpression(arg) &&
    Node.isIdentifier(arg.getExpression()) &&
    containsPipeCapture(arg)
  ) {
    return [
      {
        kind: "pipe-step",
        paramName: "$1",
        body: [
          {
            kind: "helper-call",
            helper: arg.getExpression().getText(),
            args: arg
              .getArguments()
              .filter(Node.isExpression)
              .map((stageArg) =>
                lowerExpression(stageArg, entity, extendLoweringNames(names, ["$1"])),
              ),
          },
        ],
      },
    ];
  }
  if (Node.isExpression(arg)) {
    return [lowerExpression(arg, entity, names)];
  }
  return [];
}
