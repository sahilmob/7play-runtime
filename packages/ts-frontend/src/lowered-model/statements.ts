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
import { parseObservableSubscription } from "@/lib/observable-chain";

import type { SemanticEntityModel } from "@/semantic-model";

import {
  getStateAssignmentTarget,
  lowerExpression,
  lowerQueryPredicate,
  lowerSourceMapper,
} from "./expressions";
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
    return {
      kind: "helper-call",
      helper,
      args: expression
        .getArguments()
        .filter(Node.isExpression)
        .map((arg) => lowerExpression(arg, entity, names)),
    };
  }

  if (Node.isCallExpression(expression)) {
    const parsedObservableSubscription = parseObservableSubscription(expression);
    if (parsedObservableSubscription) {
      return lowerObservableSubscriptionStatement(parsedObservableSubscription, entity, names);
    }
  }

  return {
    kind: "expression",
    expression: lowerExpression(expression, entity, names),
  };
}

function lowerObservableSubscriptionStatement(
  parsed: Exclude<ReturnType<typeof parseObservableSubscription>, null>,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStatement | null {
  let source = lowerExpression(parsed.source, entity, names);
  for (const operator of parsed.operators) {
    source = lowerObservableOperator(source, operator, entity, names);
  }
  const paramName = parsed.callback.getParameters()[0]?.getName() ?? "value";
  return {
    kind: "observe",
    source,
    callback: {
      kind: "observe-callback",
      paramName,
      body: lowerFunctionBody(parsed.callback, entity, extendLoweringNames(names, [paramName])),
    },
  };
}

function lowerObservableOperator(
  currentSource: import("./types").LoweredExpression,
  operator: CallExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): import("./types").LoweredExpression {
  const callee = operator.getExpression();
  if (!Node.isIdentifier(callee)) {
    return currentSource;
  }
  const helper = callee.getText();
  if (helper === "filter") {
    const [predicateArg] = operator.getArguments();
    if (
      predicateArg &&
      (Node.isArrowFunction(predicateArg) || Node.isFunctionExpression(predicateArg))
    ) {
      return {
        kind: "helper-call",
        helper: "filter",
        args: [currentSource, lowerQueryPredicate(predicateArg, entity, names)],
      };
    }
    return currentSource;
  }
  if (helper === "map") {
    const [mapperArg] = operator.getArguments();
    if (mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))) {
      return {
        kind: "helper-call",
        helper: "map",
        args: [currentSource, lowerSourceMapper(mapperArg, entity, names)],
      };
    }
    return currentSource;
  }
  if (helper === "concatMap") {
    const [mapperArg] = operator.getArguments();
    if (mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))) {
      return {
        kind: "helper-call",
        helper: "concatMap",
        args: [currentSource, lowerSourceMapper(mapperArg, entity, names)],
      };
    }
    return currentSource;
  }
  if (helper === "shareLatest") {
    return {
      kind: "helper-call",
      helper: "shareLatest",
      args: [currentSource],
    };
  }
  if (helper === "tap") {
    const [stepArg] = operator.getArguments();
    if (stepArg && (Node.isArrowFunction(stepArg) || Node.isFunctionExpression(stepArg))) {
      return {
        kind: "helper-call",
        helper: "tap",
        args: [
          currentSource,
          {
            kind: "pipe-step",
            paramName: stepArg.getParameters()[0]?.getName() ?? "value",
            body: lowerFunctionBody(
              stepArg,
              entity,
              extendLoweringNames(names, [stepArg.getParameters()[0]?.getName() ?? "value"]),
            ),
          },
        ],
      };
    }
    return currentSource;
  }
  if (helper === "take" || helper === "delay") {
    const [arg] = operator.getArguments();
    if (arg && Node.isExpression(arg)) {
      return {
        kind: "helper-call",
        helper,
        args: [currentSource, lowerExpression(arg, entity, names)],
      };
    }
    return currentSource;
  }
  if (helper === "distinctUntilChanged") {
    return {
      kind: "helper-call",
      helper: "distinctUntilChanged",
      args: [currentSource],
    };
  }
  if (helper === "debounceTime") {
    const [delayArg] = operator.getArguments();
    if (delayArg && Node.isExpression(delayArg)) {
      return {
        kind: "helper-call",
        helper: "debounceTime",
        args: [currentSource, lowerExpression(delayArg, entity, names)],
      };
    }
    return currentSource;
  }
  return currentSource;
}
