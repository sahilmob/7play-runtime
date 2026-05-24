import {
  ALLOWED_FUNCTION_BODY_CALLS,
  FUNCTION_BODY_HELPER_SPECS,
  FunctionBodyArgExpectation,
  FunctionBodyHelperSpec,
  SOUND_OPTION_SPECS,
} from "@/lib/builtins";
import { pushDiagnostic } from "@/lib/diagnostics";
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
  ObjectLiteralExpression,
  PropertyAccessExpression,
  Statement,
  SyntaxKind,
  VariableDeclarationKind,
  VariableStatement,
  WhileStatement,
} from "ts-morph";
import {
  createFunctionScope,
  declareFunctionScopeBinding,
  FunctionScope,
  getKnownFunctionScopeCategory,
  validateExpressionAccess,
} from "./access";
import { validateComponentOverrideObject } from "./component";
import { inferExpressionCategory, validateExpectedExpressionCategory } from "./expression";
import { getEntityBindingName, ValidationCtx } from "./shared";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

type StatementValidator = (
  systemPath: string,
  statement: Statement,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => void;

type StateMutationTargetInfo = {
  entityName: string;
  stateKey?: string;
};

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
  declareFunctionScopeBinding(scope, "self", "entity");
  declareFunctionScopeBinding(scope, "world", "world");
  const currentEntityName = getEntityBindingName(ownerEntityPath);
  validateFunctionBodyWithScope(systemPath, fn, ctx, scope, currentEntityName);
};

const validateFunctionBodyWithScope = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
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

  pushDiagnostic(
    ctx,
    statement,
    `${systemPath} contains unsupported statement kind "${statement.getKindName()}".`,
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
      pushDiagnostic(ctx, initializer, `${systemPath} only supports const loop initializers.`);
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
      pushDiagnostic(ctx, initializer, `${systemPath} only supports const for-of bindings.`);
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
    pushDiagnostic(ctx, statement, `${systemPath} only supports const variable declarations.`);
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
    if (Node.isSpreadAssignment(descendant)) {
      pushDiagnostic(
        ctx,
        descendant,
        `${systemPath} does not support object spread syntax in function bodies; object replacement merges existing fields implicitly.`,
      );
      continue;
    }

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

  if (
    !isAllowedStateMutationTarget(expression.getLeft(), scope) &&
    !isAllowedStructuredMutationTarget(
      systemPath,
      expression.getLeft(),
      ctx,
      scope,
      currentEntityName,
    )
  ) {
    pushDiagnostic(ctx, expression.getLeft(), `${systemPath} can only mutate state targets.`);
    return;
  }

  const targetInfo = getStateMutationTargetInfo(expression.getLeft(), currentEntityName, scope);
  if (!targetInfo?.stateKey) {
    return;
  }

  const entityInfo = ctx.analysis.entitiesByName.get(targetInfo.entityName);
  const collectionInfo = ctx.analysis.collectionsByName.get(targetInfo.entityName);
  const expectedCategory =
    entityInfo?.stateFields.get(targetInfo.stateKey) ??
    collectionInfo?.itemStateFields.get(targetInfo.stateKey);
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

const isAllowedStructuredMutationTarget = (
  systemPath: string,
  expression: Expression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
): boolean => {
  const root = getStructuredMutationRoot(expression);
  if (!root) {
    return false;
  }

  return (
    inferExpressionCategory(systemPath, root, ctx, {
      scope,
      currentEntityName,
    }).category === "structured"
  );
};

const getStructuredMutationRoot = (expression: Expression): Expression | null => {
  let current: Expression = expression;

  while (Node.isPropertyAccessExpression(current) || Node.isElementAccessExpression(current)) {
    current = current.getExpression();
  }

  return current;
};

const isAllowedStateMutationTarget = (expression: Expression, scope: FunctionScope): boolean => {
  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  if (getCollectionStateMutationTargetInfo(expression)) {
    return true;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return false;
  }

  return (
    (chain[0] === "self" && chain[1] === "state" && chain.length === 3) ||
    (chain[0] === "world" && chain[2] === "state" && chain.length === 4) ||
    ((getKnownFunctionScopeCategory(scope, chain[0]!) === "entity" ||
      getKnownFunctionScopeCategory(scope, chain[0]!) === "runtimeObject") &&
      chain[1] === "state" &&
      chain.length === 3)
  );
};

const getStateMutationTargetInfo = (
  expression: Expression,
  currentEntityName: string,
  scope: FunctionScope,
): StateMutationTargetInfo | null => {
  if (!Node.isPropertyAccessExpression(expression)) {
    return null;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return null;
  }

  if (chain[0] === "self" && chain[1] === "state") {
    return {
      entityName: currentEntityName,
      stateKey: chain[2],
    };
  }

  if (chain[0] === "world" && chain[2] === "state") {
    return {
      entityName: chain[1],
      stateKey: chain[3],
    };
  }

  if (
    (getKnownFunctionScopeCategory(scope, chain[0]!) === "entity" ||
      getKnownFunctionScopeCategory(scope, chain[0]!) === "runtimeObject") &&
    chain[1] === "state"
  ) {
    return {
      entityName: chain[0]!,
      stateKey: chain[2],
    };
  }

  const collectionTarget = getCollectionStateMutationTargetInfo(expression);
  if (collectionTarget) {
    return collectionTarget;
  }

  return null;
};

const getCollectionStateMutationTargetInfo = (
  expression: Expression,
): StateMutationTargetInfo | null => {
  if (!Node.isPropertyAccessExpression(expression) || expression.getName() === "state") {
    return null;
  }

  const stateAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(stateAccess) || stateAccess.getName() !== "state") {
    return null;
  }
  const itemAccess = stateAccess.getExpression();
  if (!Node.isElementAccessExpression(itemAccess)) {
    return null;
  }
  const collectionTarget = itemAccess.getExpression();
  if (!Node.isPropertyAccessExpression(collectionTarget)) {
    return null;
  }
  const chain = getPropertyAccessChain(collectionTarget);
  if (!chain || chain[0] !== "world" || chain.length !== 2) {
    return null;
  }

  return {
    entityName: chain[1]!,
    stateKey: expression.getName(),
  };
};

const getPropertyAccessChain = (expression: PropertyAccessExpression): string[] | null => {
  const segments: string[] = [expression.getName()];
  let current = expression.getExpression();

  while (Node.isPropertyAccessExpression(current)) {
    segments.unshift(current.getName());
    current = current.getExpression();
  }

  if (!Node.isIdentifier(current)) {
    return null;
  }

  segments.unshift(current.getText());
  return segments;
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
      pushDiagnostic(ctx, callee, `${systemPath} uses unsupported helper "${helperName}".`);
      return;
    }

    validateHelperCallArguments(systemPath, helperName, expression, ctx, scope, currentEntityName);
    return;
  }

  if (Node.isPropertyAccessExpression(callee)) {
    return;
  }

  pushDiagnostic(ctx, callee, `${systemPath} must use named helper calls only.`);
};

const validateHelperCallArguments = (
  systemPath: string,
  helperName: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  if (helperName === "render") {
    validateRenderHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "whileOverlapping") {
    validateWhileOverlappingHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "soundController" || helperName === "playSoundOnce") {
    validateSoundPlaybackHelperCall(
      systemPath,
      helperName,
      expression,
      ctx,
      scope,
      currentEntityName,
    );
    return;
  }

  const helperSpec = FUNCTION_BODY_HELPER_SPECS[
    helperName as keyof typeof FUNCTION_BODY_HELPER_SPECS
  ] as FunctionBodyHelperSpec | undefined;
  if (!helperSpec) {
    return;
  }

  const args = expression.getArguments();
  const expectedArgs = helperSpec.args ?? [];
  const minArgs = helperSpec.minArgs ?? expectedArgs.length;
  const maxArgs = helperSpec.maxArgs ?? expectedArgs.length;
  if (args.length < minArgs || args.length > maxArgs) {
    pushDiagnostic(
      ctx,
      expression,
      minArgs === maxArgs
        ? `${systemPath}.${helperName} must receive exactly ${minArgs} argument${minArgs === 1 ? "" : "s"}.`
        : `${systemPath}.${helperName} must receive between ${minArgs} and ${maxArgs} arguments.`,
    );
    return;
  }

  for (const [index, arg] of args.entries()) {
    if (!Node.isExpression(arg)) {
      continue;
    }

    const expectedCategory = expectedArgs[index];
    if (!expectedCategory) {
      continue;
    }

    const inferred = inferExpressionCategory(systemPath, arg, ctx, {
      scope,
      currentEntityName,
    });
    if (isCategoryMismatch(expectedCategory, inferred.category)) {
      pushDiagnostic(
        ctx,
        arg,
        `${systemPath}.${helperName} argument ${index + 1} must be ${formatExpectedCategory(expectedCategory)}.`,
      );
    }
  }
};

const validateWhileOverlappingHelperCall = (
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  const args = expression.getArguments();
  if (args.length !== 2) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.whileOverlapping must receive exactly 2 arguments.`,
    );
    return;
  }

  const targetArg = args[0];
  if (targetArg && Node.isExpression(targetArg)) {
    const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
      scope,
      currentEntityName,
    });
    if (isCategoryMismatch(["entity", "runtimeObject"], inferred.category)) {
      pushDiagnostic(
        ctx,
        targetArg,
        `${systemPath}.whileOverlapping argument 1 must be "entity" or "runtimeObject".`,
      );
    }
  }

  const callbackArg = args[1];
  if (
    !callbackArg ||
    (!Node.isArrowFunction(callbackArg) && !Node.isFunctionExpression(callbackArg))
  ) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.whileOverlapping argument 2 must be a function callback.`,
    );
    return;
  }

  if (callbackArg.isAsync()) {
    pushDiagnostic(ctx, callbackArg, `${systemPath}.whileOverlapping callbacks cannot be async.`);
  }

  if (callbackArg.getFirstChildByKind(SyntaxKind.AsteriskToken)) {
    pushDiagnostic(
      ctx,
      callbackArg,
      `${systemPath}.whileOverlapping callbacks cannot be generators.`,
    );
  }

  const callbackParams = callbackArg.getParameters();
  if (callbackParams.length !== 2) {
    pushDiagnostic(
      ctx,
      callbackArg,
      `${systemPath}.whileOverlapping callbacks must declare exactly 2 parameters: (self, world).`,
    );
  } else if (callbackParams[0]?.getName() !== "self" || callbackParams[1]?.getName() !== "world") {
    pushDiagnostic(
      ctx,
      callbackArg,
      `${systemPath}.whileOverlapping callback parameters must be named exactly (self, world).`,
    );
  }

  validateFunctionBody(systemPath, callbackArg, ctx, `${currentEntityName}`);
};

const validateSoundPlaybackHelperCall = (
  systemPath: string,
  helperName: "soundController" | "playSoundOnce",
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  const helperSpec = FUNCTION_BODY_HELPER_SPECS[helperName] as FunctionBodyHelperSpec;
  const args = expression.getArguments();
  const minArgs = helperSpec.minArgs ?? 1;
  const maxArgs = helperSpec.maxArgs ?? 2;
  if (args.length < minArgs || args.length > maxArgs) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.${helperName} must receive between ${minArgs} and ${maxArgs} arguments.`,
    );
    return;
  }

  const soundArg = args[0];
  if (soundArg && Node.isExpression(soundArg)) {
    const inferred = inferExpressionCategory(systemPath, soundArg, ctx, {
      scope,
      currentEntityName,
    });
    if (isCategoryMismatch("sound", inferred.category)) {
      pushDiagnostic(
        ctx,
        soundArg,
        `${systemPath}.${helperName} argument 1 must be a sound expression.`,
      );
    }
  }

  const optionsArg = args[1];
  if (!optionsArg) {
    return;
  }

  if (!Node.isObjectLiteralExpression(optionsArg)) {
    return;
  }

  validateSoundOptionsObject(
    `${systemPath}.${helperName}`,
    optionsArg,
    ctx,
    scope,
    currentEntityName,
  );
};

const validateRenderHelperCall = (
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  const helperSpec = FUNCTION_BODY_HELPER_SPECS.render as FunctionBodyHelperSpec;
  const args = expression.getArguments();
  const minArgs = helperSpec.minArgs ?? 1;
  const maxArgs = helperSpec.maxArgs ?? 2;
  if (args.length < minArgs || args.length > maxArgs) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.render must receive between ${minArgs} and ${maxArgs} arguments.`,
    );
    return;
  }

  const targetArg = args[0];
  if (targetArg && Node.isExpression(targetArg)) {
    const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
      scope,
      currentEntityName,
    });
    const expectedCategory = helperSpec.args?.[0] ?? ["prefab", "entity"];
    if (isCategoryMismatch(expectedCategory, inferred.category)) {
      pushDiagnostic(
        ctx,
        targetArg,
        `${systemPath}.render argument 1 must be ${formatExpectedCategory(expectedCategory)}.`,
      );
    }
  }

  const overridesArg = args[1];
  if (!overridesArg || !Node.isExpression(overridesArg)) {
    return;
  }

  validateComponentOverrideObject(`${systemPath}.render`, overridesArg, ctx, currentEntityName);
};

const validateSoundOptionsObject = (
  systemPath: string,
  options: ObjectLiteralExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
) => {
  for (const property of options.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const optionKey = property.getName() as keyof typeof SOUND_OPTION_SPECS;
    const expectedCategory = SOUND_OPTION_SPECS[optionKey];
    if (!expectedCategory) {
      continue;
    }

    const initializer = property.getInitializer();
    if (initializer && Node.isExpression(initializer)) {
      validateExpectedExpressionCategory(
        systemPath,
        optionKey,
        initializer,
        expectedCategory,
        ctx,
        {
          scope,
          currentEntityName,
        },
      );
    }
  }
};

const isCategoryMismatch = (
  expected: FunctionBodyArgExpectation,
  actual: ReturnType<typeof inferExpressionCategory>["category"],
): boolean => {
  if (actual === "unknown") {
    return false;
  }

  if (expected === "vector" && actual === "structured") {
    return false;
  }

  return Array.isArray(expected) ? !expected.includes(actual) : actual !== expected;
};

const formatExpectedCategory = (expected: FunctionBodyArgExpectation): string =>
  Array.isArray(expected)
    ? expected.map((category) => `"${category}"`).join(" or ")
    : `a ${expected} expression`;
