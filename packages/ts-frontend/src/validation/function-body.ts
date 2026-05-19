import { ALLOWED_FUNCTION_BODY_CALLS } from "@/lib/builtins";
import { createDiagnostic } from "@/lib/diagnostics";
import { ValidationCtx } from "@/types";
import {
  ArrowFunction,
  BinaryExpression,
  Block,
  Expression,
  ExpressionStatement,
  ForOfStatement,
  ForStatement,
  FunctionExpression,
  IfStatement,
  MethodDeclaration,
  Node,
  Statement,
  SyntaxKind,
  VariableDeclarationKind,
  VariableStatement,
  WhileStatement,
  ts,
} from "ts-morph";
import { isAllowedStateMutationTarget } from "./state";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

type StatementValidator = (systemPath: string, statement: Statement, ctx: ValidationCtx) => void;

const ASSIGNMENT_OPERATORS = new Set<SyntaxKind>([
  SyntaxKind.EqualsToken,
  SyntaxKind.PlusEqualsToken,
  SyntaxKind.MinusEqualsToken,
  SyntaxKind.AsteriskEqualsToken,
  SyntaxKind.AsteriskAsteriskEqualsToken,
  SyntaxKind.SlashEqualsToken,
  SyntaxKind.PercentEqualsToken,
]);

const STATEMENT_VALIDATORS = new Map<SyntaxKind, StatementValidator>([
  [
    SyntaxKind.Block,
    (systemPath, statement, ctx) => validateBlock(systemPath, statement as Block, ctx),
  ],
  [
    SyntaxKind.IfStatement,
    (systemPath, statement, ctx) => validateIfStatement(systemPath, statement as IfStatement, ctx),
  ],
  [
    SyntaxKind.ForStatement,
    (systemPath, statement, ctx) =>
      validateForStatement(systemPath, statement as ForStatement, ctx),
  ],
  [
    SyntaxKind.ForOfStatement,
    (systemPath, statement, ctx) =>
      validateForOfStatement(systemPath, statement as ForOfStatement, ctx),
  ],
  [
    SyntaxKind.WhileStatement,
    (systemPath, statement, ctx) =>
      validateWhileStatement(systemPath, statement as WhileStatement, ctx),
  ],
  [
    SyntaxKind.VariableStatement,
    (systemPath, statement, ctx) =>
      validateVariableStatement(systemPath, statement as VariableStatement, ctx),
  ],
  [
    SyntaxKind.ExpressionStatement,
    (systemPath, statement, ctx) =>
      validateExpressionStatement(systemPath, statement as ExpressionStatement, ctx),
  ],
]);

export const validateFunctionBody = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
) => {
  const body = fn.getBody();
  if (!body) {
    return;
  }

  if (Node.isExpression(body)) {
    validateExpression(systemPath, body, ctx);
    return;
  }

  if (Node.isBlock(body)) {
    validateBlock(systemPath, body, ctx);
  }
};

const validateBlock = (systemPath: string, block: Block, ctx: ValidationCtx) => {
  for (const statement of block.getStatements()) {
    validateStatement(systemPath, statement, ctx);
  }
};

const validateStatement = (systemPath: string, statement: Statement, ctx: ValidationCtx) => {
  const validator = STATEMENT_VALIDATORS.get(statement.getKind());
  if (validator) {
    validator(systemPath, statement, ctx);
    return;
  }

  ctx.diagnostics.push(
    createDiagnostic(
      ctx.sourceFile,
      statement,
      ts.DiagnosticCategory.Error,
      1000,
      `${systemPath} contains unsupported statement kind "${statement.getKindName()}".`,
    ),
  );
};

const validateIfStatement = (systemPath: string, statement: IfStatement, ctx: ValidationCtx) => {
  validateExpression(systemPath, statement.getExpression(), ctx);
  validateStatement(systemPath, statement.getThenStatement(), ctx);

  const elseStatement = statement.getElseStatement();
  if (elseStatement) {
    validateStatement(systemPath, elseStatement, ctx);
  }
};

const validateForStatement = (systemPath: string, statement: ForStatement, ctx: ValidationCtx) => {
  const initializer = statement.getInitializer();
  if (initializer && Node.isVariableDeclarationList(initializer)) {
    if (initializer.getDeclarationKind() !== VariableDeclarationKind.Const) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          initializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${systemPath} only supports const loop initializers.`,
        ),
      );
    }
  } else if (initializer) {
    validateExpression(systemPath, initializer, ctx);
  }

  const condition = statement.getCondition();
  if (condition) {
    validateExpression(systemPath, condition, ctx);
  }

  const incrementor = statement.getIncrementor();
  if (incrementor) {
    validateExpression(systemPath, incrementor, ctx);
  }

  validateStatement(systemPath, statement.getStatement(), ctx);
};

const validateForOfStatement = (
  systemPath: string,
  statement: ForOfStatement,
  ctx: ValidationCtx,
) => {
  const initializer = statement.getInitializer();
  if (Node.isVariableDeclarationList(initializer)) {
    if (initializer.getDeclarationKind() !== VariableDeclarationKind.Const) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          initializer,
          ts.DiagnosticCategory.Error,
          1000,
          `${systemPath} only supports const for-of bindings.`,
        ),
      );
    }
  } else {
    validateExpression(systemPath, initializer, ctx);
  }

  validateExpression(systemPath, statement.getExpression(), ctx);
  validateStatement(systemPath, statement.getStatement(), ctx);
};

const validateWhileStatement = (
  systemPath: string,
  statement: WhileStatement,
  ctx: ValidationCtx,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx);
  validateStatement(systemPath, statement.getStatement(), ctx);
};

const validateVariableStatement = (
  systemPath: string,
  statement: VariableStatement,
  ctx: ValidationCtx,
) => {
  if (statement.getDeclarationKind() !== VariableDeclarationKind.Const) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        statement,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} only supports const variable declarations.`,
      ),
    );
  }

  for (const declaration of statement.getDeclarations()) {
    const initializer = declaration.getInitializer();
    if (initializer) {
      validateExpression(systemPath, initializer, ctx);
    }
  }
};

const validateExpressionStatement = (
  systemPath: string,
  statement: ExpressionStatement,
  ctx: ValidationCtx,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx);
};

const validateExpression = (systemPath: string, expression: Expression, ctx: ValidationCtx) => {
  if (Node.isBinaryExpression(expression)) {
    validateBinaryExpression(systemPath, expression, ctx);
  }

  if (Node.isCallExpression(expression)) {
    validateCallExpression(systemPath, expression, ctx);
  }

  for (const descendant of expression.getDescendants()) {
    if (Node.isCallExpression(descendant)) {
      validateCallExpression(systemPath, descendant, ctx);
      continue;
    }

    if (Node.isBinaryExpression(descendant)) {
      validateBinaryExpression(systemPath, descendant, ctx);
    }
  }
};

const validateBinaryExpression = (
  systemPath: string,
  expression: BinaryExpression,
  ctx: ValidationCtx,
) => {
  const operator = expression.getOperatorToken().getKind();
  if (!ASSIGNMENT_OPERATORS.has(operator)) {
    return;
  }

  if (!isAllowedStateMutationTarget(expression.getLeft())) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        expression.getLeft(),
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath} can only mutate state targets.`,
      ),
    );
  }
};

const validateCallExpression = (
  systemPath: string,
  expression: import("ts-morph").CallExpression,
  ctx: ValidationCtx,
) => {
  const callee = expression.getExpression();

  if (Node.isIdentifier(callee)) {
    const helperName = callee.getText();
    if (!ALLOWED_FUNCTION_BODY_CALLS.has(helperName)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          callee,
          ts.DiagnosticCategory.Error,
          1000,
          `${systemPath} uses unsupported helper "${helperName}".`,
        ),
      );
    }
    return;
  }

  if (Node.isPropertyAccessExpression(callee)) {
    return;
  }

  ctx.diagnostics.push(
    createDiagnostic(
      ctx.sourceFile,
      callee,
      ts.DiagnosticCategory.Error,
      1000,
      `${systemPath} must use named helper calls only.`,
    ),
  );
};
