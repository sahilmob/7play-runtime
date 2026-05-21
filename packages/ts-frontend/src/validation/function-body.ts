import {
  ALLOWED_FUNCTION_BODY_CALLS,
  FUNCTION_BODY_HELPER_SPECS,
  FunctionBodyArgCategory,
} from "@/lib/builtins";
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
import { inferExpressionCategory, validateExpectedExpressionCategory } from "./expression";
import { getStateMutationTargetInfo, isAllowedStateMutationTarget } from "./state";
import { getEntityBindingName, ValidationCtx } from "./shared";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

type StatementValidator = (
  systemPath: string,
  statement: Statement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateBlock(systemPath, statement as Block, ctx, scope, currentEntityName),
  ],
  [
    SyntaxKind.IfStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateIfStatement(systemPath, statement as IfStatement, ctx, scope, currentEntityName),
  ],
  [
    SyntaxKind.ForStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateForStatement(systemPath, statement as ForStatement, ctx, scope, currentEntityName),
  ],
  [
    SyntaxKind.ForOfStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateForOfStatement(
        systemPath,
        statement as ForOfStatement,
        ctx,
        scope,
        currentEntityName,
      ),
  ],
  [
    SyntaxKind.WhileStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateWhileStatement(
        systemPath,
        statement as WhileStatement,
        ctx,
        scope,
        currentEntityName,
      ),
  ],
  [
    SyntaxKind.VariableStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateVariableStatement(
        systemPath,
        statement as VariableStatement,
        ctx,
        scope,
        currentEntityName,
      ),
  ],
  [
    SyntaxKind.ExpressionStatement,
    (systemPath, statement, ctx, scope, currentEntityName) =>
      validateExpressionStatement(
        systemPath,
        statement as ExpressionStatement,
        ctx,
        scope,
        currentEntityName,
      ),
  ],
]);

export const validateFunctionBody = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
  ownerEntityPath: string,
) => {
  const scope = createFunctionScope();
  const currentEntityName = getEntityBindingName(ownerEntityPath);
  const body = fn.getBody();
  if (!body) {
    return;
  }

  if (Node.isExpression(body)) {
    validateExpression(systemPath, body, ctx, scope, currentEntityName);
    return;
  }

  if (Node.isBlock(body)) {
    validateBlock(systemPath, body, ctx, scope, currentEntityName);
  }
};

const validateBlock = (
  systemPath: string,
  block: Block,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
) => {
  const scope = createFunctionScope(parentScope);
  for (const statement of block.getStatements()) {
    validateStatement(systemPath, statement, ctx, scope, currentEntityName);
  }
};

const validateStatement = (
  systemPath: string,
  statement: Statement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  const validator = STATEMENT_VALIDATORS.get(statement.getKind());
  if (validator) {
    validator(systemPath, statement, ctx, scope, currentEntityName);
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
  currentEntityName: string,
) => {
  validateExpectedExpressionCategory(systemPath, "if", statement.getExpression(), "boolean", ctx, {
    scope,
    currentEntityName,
  });
  validateExpression(systemPath, statement.getExpression(), ctx, scope, currentEntityName);
  validateStatement(systemPath, statement.getThenStatement(), ctx, scope, currentEntityName);

  const elseStatement = statement.getElseStatement();
  if (elseStatement) {
    validateStatement(systemPath, elseStatement, ctx, scope, currentEntityName);
  }
};

const validateForStatement = (
  systemPath: string,
  statement: ForStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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
      let category: ReturnType<typeof inferExpressionCategory>["category"] = "unknown";
      const declarationInitializer = declaration.getInitializer();
      if (declarationInitializer) {
        validateExpression(systemPath, declarationInitializer, ctx, scope, currentEntityName);
        category = inferExpressionCategory(systemPath, declarationInitializer, ctx, {
          scope,
          currentEntityName,
        }).category;
      }
      declareFunctionScopeBinding(loopScope, declaration.getName(), category);
    }
  } else if (initializer) {
    validateExpression(systemPath, initializer, ctx, scope, currentEntityName);
  }

  const condition = statement.getCondition();
  if (condition) {
    validateExpectedExpressionCategory(systemPath, "for", condition, "boolean", ctx, {
      scope: loopScope,
      currentEntityName,
    });
    validateExpression(systemPath, condition, ctx, loopScope, currentEntityName);
  }

  const incrementor = statement.getIncrementor();
  if (incrementor) {
    validateExpression(systemPath, incrementor, ctx, loopScope, currentEntityName);
  }

  validateStatement(systemPath, statement.getStatement(), ctx, loopScope, currentEntityName);
};

const validateForOfStatement = (
  systemPath: string,
  statement: ForOfStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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
      let category: ReturnType<typeof inferExpressionCategory>["category"] = "unknown";
      const declarationInitializer = declaration.getInitializer();
      if (declarationInitializer) {
        validateExpression(systemPath, declarationInitializer, ctx, scope, currentEntityName);
        category = inferExpressionCategory(systemPath, declarationInitializer, ctx, {
          scope,
          currentEntityName,
        }).category;
      }
      declareFunctionScopeBinding(loopScope, declaration.getName(), category);
    }
  } else {
    validateExpression(systemPath, initializer, ctx, scope, currentEntityName);
  }

  validateExpression(systemPath, statement.getExpression(), ctx, scope, currentEntityName);
  validateStatement(systemPath, statement.getStatement(), ctx, loopScope, currentEntityName);
};

const validateWhileStatement = (
  systemPath: string,
  statement: WhileStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  validateExpectedExpressionCategory(
    systemPath,
    "while",
    statement.getExpression(),
    "boolean",
    ctx,
    { scope, currentEntityName },
  );
  validateExpression(systemPath, statement.getExpression(), ctx, scope, currentEntityName);
  validateStatement(systemPath, statement.getStatement(), ctx, scope, currentEntityName);
};

const validateVariableStatement = (
  systemPath: string,
  statement: VariableStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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
    let category: ReturnType<typeof inferExpressionCategory>["category"] = "unknown";
    const initializer = declaration.getInitializer();
    if (initializer) {
      validateExpression(systemPath, initializer, ctx, scope, currentEntityName);
      category = inferExpressionCategory(systemPath, initializer, ctx, {
        scope,
        currentEntityName,
      }).category;
    }
    declareFunctionScopeBinding(scope, declaration.getName(), category);
  }
};

const validateExpressionStatement = (
  systemPath: string,
  statement: ExpressionStatement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  validateExpression(systemPath, statement.getExpression(), ctx, scope, currentEntityName);
};

const validateExpression = (
  systemPath: string,
  expression: Expression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  if (Node.isBinaryExpression(expression)) {
    validateBinaryExpression(systemPath, expression, ctx, scope, currentEntityName);
  }

  if (Node.isCallExpression(expression)) {
    validateCallExpression(systemPath, expression, ctx, scope, currentEntityName);
  }

  validateExpressionAccess(systemPath, expression, scope, ctx);

  for (const descendant of expression.getDescendants()) {
    if (Node.isCallExpression(descendant)) {
      validateCallExpression(systemPath, descendant, ctx, scope, currentEntityName);
      continue;
    }

    if (Node.isBinaryExpression(descendant)) {
      validateBinaryExpression(systemPath, descendant, ctx, scope, currentEntityName);
    }
  }
};

const validateBinaryExpression = (
  systemPath: string,
  expression: BinaryExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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
    return;
  }

  const targetInfo = getStateMutationTargetInfo(expression.getLeft(), currentEntityName);
  if (!targetInfo?.stateKey) {
    return;
  }

  const entityInfo = ctx.analysis.entitiesByName.get(targetInfo.entityName);
  const expectedCategory = entityInfo?.stateFields.get(targetInfo.stateKey);
  if (!expectedCategory) {
    return;
  }

  validateExpectedExpressionCategory(
    systemPath,
    `${targetInfo.entityName}.state.${targetInfo.stateKey}`,
    expression.getRight(),
    expectedCategory,
    ctx,
    { scope, currentEntityName },
  );
};

const validateCallExpression = (
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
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

    validateHelperCallArguments(systemPath, helperName, expression, ctx, scope, currentEntityName);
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
  scope: FunctionScope,
  currentEntityName: string,
) => {
  const helperSpec =
    FUNCTION_BODY_HELPER_SPECS[helperName as keyof typeof FUNCTION_BODY_HELPER_SPECS];
  if (!helperSpec) {
    return;
  }

  const args = expression.getArguments();
  if (args.length !== helperSpec.args.length) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        expression,
        ts.DiagnosticCategory.Error,
        1000,
        `${systemPath}.${helperName} must receive exactly ${helperSpec.args.length} argument${helperSpec.args.length === 1 ? "" : "s"}.`,
      ),
    );
    return;
  }

  for (const [index, arg] of args.entries()) {
    if (!Node.isExpression(arg)) {
      continue;
    }

    const inferred = inferExpressionCategory(systemPath, arg, ctx, {
      scope,
      currentEntityName,
    });
    const expectedCategory = helperSpec.args[index];
    if (expectedCategory && isCategoryMismatch(expectedCategory, inferred.category)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          arg,
          ts.DiagnosticCategory.Error,
          1000,
          `${systemPath}.${helperName} argument ${index + 1} must be a ${expectedCategory} expression.`,
        ),
      );
    }
  }
};

const isCategoryMismatch = (
  expected: FunctionBodyArgCategory,
  actual: ReturnType<typeof inferExpressionCategory>["category"],
): boolean => actual !== "unknown" && actual !== expected;
