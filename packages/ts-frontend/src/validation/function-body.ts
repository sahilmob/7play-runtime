import { ALLOWED_FUNCTION_BODY_CALLS } from "@/lib/builtins";
import { createDiagnostic } from "@/lib/diagnostics";
import {
  ArrowFunction,
  BinaryExpression,
  Block,
  CallExpression,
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
import {
  createFunctionScope,
  declareFunctionScopeBinding,
  FunctionScope,
  validateExpressionAccess,
} from "./access";
import { isAllowedStateMutationTarget } from "./state";
import { ValidationCtx } from "./shared";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

type StatementValidator = (
  systemPath: string,
  statement: Statement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => void;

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
    (systemPath, statement, ctx, scope) =>
      validateBlock(systemPath, statement as Block, ctx, scope),
  ],
  [
    SyntaxKind.IfStatement,
    (systemPath, statement, ctx, scope) =>
      validateIfStatement(systemPath, statement as IfStatement, ctx, scope),
  ],
  [
    SyntaxKind.ForStatement,
    (systemPath, statement, ctx, scope) =>
      validateForStatement(systemPath, statement as ForStatement, ctx, scope),
  ],
  [
    SyntaxKind.ForOfStatement,
    (systemPath, statement, ctx, scope) =>
      validateForOfStatement(systemPath, statement as ForOfStatement, ctx, scope),
  ],
  [
    SyntaxKind.WhileStatement,
    (systemPath, statement, ctx, scope) =>
      validateWhileStatement(systemPath, statement as WhileStatement, ctx, scope),
  ],
  [
    SyntaxKind.VariableStatement,
    (systemPath, statement, ctx, scope) =>
      validateVariableStatement(systemPath, statement as VariableStatement, ctx, scope),
  ],
  [
    SyntaxKind.ExpressionStatement,
    (systemPath, statement, ctx, scope) =>
      validateExpressionStatement(systemPath, statement as ExpressionStatement, ctx, scope),
  ],
]);

export const validateFunctionBody = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
) => {
  const scope = createFunctionScope();
  const body = fn.getBody();
  if (!body) {
    return;
  }

  if (Node.isExpression(body)) {
    validateExpression(systemPath, body, ctx, scope);
    return;
  }

  if (Node.isBlock(body)) {
    validateBlock(systemPath, body, ctx, scope);
  }
};

const validateBlock = (
  systemPath: string,
  block: Block,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
) => {
  const scope = createFunctionScope(parentScope);
  for (const statement of block.getStatements()) {
    validateStatement(systemPath, statement, ctx, scope);
  }
};

const validateStatement = (
  systemPath: string,
  statement: Statement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  const validator = STATEMENT_VALIDATORS.get(statement.getKind());
  if (validator) {
    validator(systemPath, statement, ctx, scope);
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

const validateIfStatement = (
  systemPath: string,
  statement: IfStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx, scope);
  validateStatement(systemPath, statement.getThenStatement(), ctx, scope);

  const elseStatement = statement.getElseStatement();
  if (elseStatement) {
    validateStatement(systemPath, elseStatement, ctx, scope);
  }
};

const validateForStatement = (
  systemPath: string,
  statement: ForStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  const loopScope = createFunctionScope(scope);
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
    for (const declaration of initializer.getDeclarations()) {
      declareFunctionScopeBinding(loopScope, declaration.getName());
      const declarationInitializer = declaration.getInitializer();
      if (declarationInitializer) {
        validateExpression(systemPath, declarationInitializer, ctx, scope);
      }
    }
  } else if (initializer) {
    validateExpression(systemPath, initializer, ctx, scope);
  }

  const condition = statement.getCondition();
  if (condition) {
    validateExpression(systemPath, condition, ctx, loopScope);
  }

  const incrementor = statement.getIncrementor();
  if (incrementor) {
    validateExpression(systemPath, incrementor, ctx, loopScope);
  }

  validateStatement(systemPath, statement.getStatement(), ctx, loopScope);
};

const validateForOfStatement = (
  systemPath: string,
  statement: ForOfStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  const loopScope = createFunctionScope(scope);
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
    for (const declaration of initializer.getDeclarations()) {
      declareFunctionScopeBinding(loopScope, declaration.getName());
      const declarationInitializer = declaration.getInitializer();
      if (declarationInitializer) {
        validateExpression(systemPath, declarationInitializer, ctx, scope);
      }
    }
  } else {
    validateExpression(systemPath, initializer, ctx, scope);
  }

  validateExpression(systemPath, statement.getExpression(), ctx, scope);
  validateStatement(systemPath, statement.getStatement(), ctx, loopScope);
};

const validateWhileStatement = (
  systemPath: string,
  statement: WhileStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx, scope);
  validateStatement(systemPath, statement.getStatement(), ctx, scope);
};

const validateVariableStatement = (
  systemPath: string,
  statement: VariableStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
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
    declareFunctionScopeBinding(scope, declaration.getName());
    const initializer = declaration.getInitializer();
    if (initializer) {
      validateExpression(systemPath, initializer, ctx, scope);
    }
  }
};

const validateExpressionStatement = (
  systemPath: string,
  statement: ExpressionStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx, scope);
};

const validateExpression = (
  systemPath: string,
  expression: Expression,
  ctx: ValidationCtx,
  scope: FunctionScope,
) => {
  if (Node.isBinaryExpression(expression)) {
    validateBinaryExpression(systemPath, expression, ctx);
  }

  if (Node.isCallExpression(expression)) {
    validateCallExpression(systemPath, expression, ctx);
  }

  validateExpressionAccess(systemPath, expression, scope, ctx);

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
  expression: CallExpression,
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
      return;
    }

    validateHelperCallArguments(systemPath, helperName, expression, ctx);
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

const validateHelperCallArguments = (
  systemPath: string,
  helperName: string,
  expression: CallExpression,
  ctx: ValidationCtx,
) => {
  switch (helperName) {
    case "moveBy":
    case "moveTo":
      validateVectorHelperCall(systemPath, helperName, expression, ctx);
      return;
    case "rotateBy":
      validateRotateByCall(systemPath, expression, ctx);
      return;
  }
};

const validateVectorHelperCall = (
  systemPath: string,
  helperName: "moveBy" | "moveTo",
  expression: CallExpression,
  ctx: ValidationCtx,
) => {
  const args = expression.getArguments();
  if (args.length !== 1) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        expression,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.${helperName} must receive exactly 1 argument.`,
      ),
    );
    return;
  }

  const arg = args[0];
  if (!Node.isExpression(arg)) {
    return;
  }

  if (!Node.isCallExpression(arg)) {
    return;
  }

  const vectorCallee = arg.getExpression();
  if (!Node.isIdentifier(vectorCallee)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        arg,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.${helperName} inline vectors must use vec3(...) or vec2(...).`,
      ),
    );
    return;
  }

  const vectorHelper = vectorCallee.getText();
  if (vectorHelper !== "vec3" && vectorHelper !== "vec2") {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        arg,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.${helperName} inline vectors must use vec3(...) or vec2(...).`,
      ),
    );
    return;
  }

  const expectedArgCount = vectorHelper === "vec3" ? 3 : 2;
  if (arg.getArguments().length !== expectedArgCount) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        arg,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.${helperName} ${vectorHelper}(...) must receive exactly ${expectedArgCount} arguments.`,
      ),
    );
  }
};

const validateRotateByCall = (
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
) => {
  const args = expression.getArguments();
  if (args.length !== 1) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        expression,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.rotateBy must receive exactly 1 argument.`,
      ),
    );
  }
};
