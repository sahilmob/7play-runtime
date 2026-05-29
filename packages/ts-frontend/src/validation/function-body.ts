import {
  ALLOWED_FUNCTION_BODY_CALLS,
  FUNCTION_BODY_HELPER_SPECS,
  FunctionBodyArgExpectation,
  FunctionBodyHelperSpec,
  SOUND_OPTION_SPECS,
} from "@/lib/builtins";
import { pushDiagnostic } from "@/lib/diagnostics";
import { isInsideImplicitPipeCaptureOperator, isInsideNestedFunction } from "@/lib/pipe-capture";
import { parseObservablePipeExpression, parseObservableSubscription } from "@/lib/observable-chain";
import { getPropertyAccessChain } from "@/lib/property-access";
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
  VariableDeclaration,
  VariableDeclarationKind,
  VariableStatement,
  WhileStatement,
} from "ts-morph";
import type { StateFieldCategory } from "@/analysis/program";
import {
  createFunctionScope,
  declareFunctionScopeBinding,
  FunctionScope,
  getKnownFunctionScopeCategory,
  validateExpressionAccess,
} from "./access";
import { validateComponentOverrideObject, validateSpawnOverrideObject } from "./component";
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
  storeKind: "state" | "fsm-context";
  entityName: string;
  stateKey?: string;
};

const FUNCTION_BODY_ASSIGNMENT_OPERATORS = new Set<SyntaxKind>([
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
  validateParentAccessUsage(systemPath, expression, ctx, currentEntityName);

  if (Node.isBinaryExpression(expression)) {
    validateBinaryExpression(systemPath, expression, ctx, scope, currentEntityName);
  }

  if (Node.isCallExpression(expression)) {
    validateCallExpression(systemPath, expression, ctx, scope, currentEntityName);
  }

  validateExpressionAccess(systemPath, expression, scope, ctx);

  for (const descendant of expression.getDescendants()) {
    if (isInsideNestedFunction(descendant, expression)) {
      continue;
    }
    if (isInsideImplicitPipeCaptureOperator(descendant, expression)) {
      continue;
    }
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

const validateParentAccessUsage = (
  systemPath: string,
  expression: Expression,
  ctx: ValidationCtx,
  currentEntityName: string,
) => {
  const validateCandidate = (candidate: Expression) => {
    if (!Node.isPropertyAccessExpression(candidate)) {
      return;
    }

    const chain = getPropertyAccessChain(candidate);
    if (!chain) {
      return;
    }
    if (chain[0] !== "self" || chain[1] !== "parent") {
      return;
    }

    const parentName = ctx.analysis.entitiesByName.get(currentEntityName)?.parentName;
    if (parentName) {
      return;
    }

    pushDiagnostic(
      ctx,
      candidate,
      `${systemPath} cannot access self.parent from a root entity with no parent.`,
    );
  };

  validateCandidate(expression);

  for (const descendant of expression.getDescendants()) {
    if (isInsideNestedFunction(descendant, expression)) {
      continue;
    }
    if (isInsideImplicitPipeCaptureOperator(descendant, expression)) {
      continue;
    }
    if (Node.isExpression(descendant)) {
      validateCandidate(descendant);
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
  if (!FUNCTION_BODY_ASSIGNMENT_OPERATORS.has(operator)) {
    return;
  }

  if (isComponentMutationTarget(expression.getLeft())) {
    pushDiagnostic(
      ctx,
      expression.getLeft(),
      `${systemPath} cannot mutate authored data components directly; use mutable state or FSM context instead.`,
    );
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

  const targetInfo = getValidatedStateMutationTargetInfo(
    expression.getLeft(),
    currentEntityName,
    scope,
  );
  if (!targetInfo?.stateKey) {
    return;
  }

  if (isDirectForeignNamedEntityStateMutation(expression.getLeft(), currentEntityName)) {
    pushDiagnostic(
      ctx,
      expression.getLeft(),
      `${systemPath} cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.`,
    );
    return;
  }

  if (isForeignNamedEntityAliasStateMutation(expression.getLeft(), currentEntityName)) {
    pushDiagnostic(
      ctx,
      expression.getLeft(),
      `${systemPath} cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.`,
    );
    return;
  }

  if (getCollectionStateMutationTargetInfo(expression.getLeft())) {
    pushDiagnostic(
      ctx,
      expression.getLeft(),
      `${systemPath} cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.`,
    );
    return;
  }

  if (isForeignCollectionAliasStateMutation(expression.getLeft())) {
    pushDiagnostic(
      ctx,
      expression.getLeft(),
      `${systemPath} cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.`,
    );
    return;
  }

  const entityInfo = ctx.analysis.entitiesByName.get(targetInfo.entityName);
  const collectionInfo = ctx.analysis.collectionsByName.get(targetInfo.entityName);
  const expectedCategory =
    targetInfo.storeKind === "fsm-context"
      ? (entityInfo?.fsmContextFields.get(targetInfo.stateKey) ??
        collectionInfo?.itemFsmContextFields.get(targetInfo.stateKey))
      : (entityInfo?.stateFields.get(targetInfo.stateKey) ??
        collectionInfo?.itemStateFields.get(targetInfo.stateKey));
  if (!expectedCategory) {
    return;
  }

  validateExpectedExpressionCategory(
    systemPath,
    `${targetInfo.entityName}.${targetInfo.storeKind === "fsm-context" ? "fsm.context" : "state"}.${targetInfo.stateKey}`,
    expression.getRight(),
    expectedCategory,
    ctx,
    { scope, currentEntityName },
  );
};

const isComponentMutationTarget = (expression: Expression): boolean => {
  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }
  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return false;
  }
  return (
    (chain[0] === "self" && chain[1] === "components" && chain.length >= 4) ||
    (chain[0] === "world" && chain[2] === "components" && chain.length >= 5) ||
    (chain[1] === "components" && chain.length >= 4)
  );
};

const isDirectForeignNamedEntityStateMutation = (
  expression: Expression,
  currentEntityName: string,
): boolean => {
  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return false;
  }

  return (
    chain[0] === "world" &&
    ((chain[2] === "state" && chain[1] !== currentEntityName) ||
      (chain[2] === "fsm" && chain[3] === "context" && chain[1] !== currentEntityName))
  );
};

const isForeignNamedEntityAliasStateMutation = (
  expression: Expression,
  currentEntityName: string,
): boolean => {
  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  const chain = getPropertyAccessChain(expression);
  if (
    !chain ||
    !(
      (chain.length === 3 && chain[1] === "state") ||
      (chain.length === 4 && chain[1] === "fsm" && chain[2] === "context")
    )
  ) {
    return false;
  }

  const root = chain[0];
  if (!root || root === "self" || root === "world") {
    return false;
  }

  const stateAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(stateAccess)) {
    return false;
  }
  const rootNode = stateAccess.getExpression();
  if (!Node.isIdentifier(rootNode)) {
    return false;
  }

  const declaration = findNearestLocalVariableDeclaration(rootNode, root);
  if (!declaration) {
    return false;
  }

  const aliasTarget = resolveNamedWorldEntityAliasTarget(declaration);
  return aliasTarget !== null && aliasTarget !== currentEntityName;
};

function resolveNamedWorldEntityAliasTarget(declaration: VariableDeclaration): string | null {
  const initializer = declaration.getInitializer();
  if (!initializer || !Node.isPropertyAccessExpression(initializer)) {
    return null;
  }

  const chain = getPropertyAccessChain(initializer);
  if (!chain || chain[0] !== "world" || chain.length !== 2) {
    return null;
  }

  return chain[1] ?? null;
}

function isForeignCollectionAliasStateMutation(expression: Expression): boolean {
  if (!Node.isPropertyAccessExpression(expression)) {
    return false;
  }

  const chain = getPropertyAccessChain(expression);
  if (
    !chain ||
    !(
      (chain.length === 3 && chain[1] === "state") ||
      (chain.length === 4 && chain[1] === "fsm" && chain[2] === "context")
    )
  ) {
    return false;
  }

  const root = chain[0];
  if (!root || root === "self" || root === "world") {
    return false;
  }

  const stateAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(stateAccess)) {
    return false;
  }
  const rootNode = stateAccess.getExpression();
  if (!Node.isIdentifier(rootNode)) {
    return false;
  }

  const declaration = findNearestLocalVariableDeclaration(rootNode, root);
  if (!declaration) {
    return false;
  }

  return resolveCollectionAliasDeclaration(declaration) !== null;
}

function resolveCollectionAliasDeclaration(declaration: VariableDeclaration): string | null {
  const initializer = declaration.getInitializer();
  if (!initializer || !Node.isElementAccessExpression(initializer)) {
    return null;
  }
  const target = initializer.getExpression();
  if (!Node.isPropertyAccessExpression(target)) {
    return null;
  }
  const chain = getPropertyAccessChain(target);
  if (!chain || chain[0] !== "world" || chain.length !== 2) {
    return null;
  }
  return chain[1] ?? null;
}

function findNearestLocalVariableDeclaration(
  identifier: import("ts-morph").Identifier,
  name: string,
): VariableDeclaration | null {
  const functionLike = identifier.getFirstAncestor(
    (ancestor) =>
      Node.isMethodDeclaration(ancestor) ||
      Node.isArrowFunction(ancestor) ||
      Node.isFunctionExpression(ancestor),
  );
  const body = functionLike?.getFirstChildByKind(SyntaxKind.Block);
  if (!body) {
    return null;
  }

  const declarations = body
    .getDescendantsOfKind(SyntaxKind.VariableDeclaration)
    .filter(
      (declaration) =>
        declaration.getName() === name && declaration.getStart() < identifier.getStart(),
    );

  return declarations.at(-1) ?? null;
}

function resolveObservableIdentifierInitializer(
  identifier: import("ts-morph").Identifier,
): Expression | null {
  const declaration = findNearestLocalVariableDeclaration(identifier, identifier.getText());
  const initializer = declaration?.getInitializer();
  if (!initializer || !Node.isExpression(initializer)) {
    return null;
  }
  return initializer;
}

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
    (chain[0] === "self" && chain[1] === "fsm" && chain[2] === "context" && chain.length === 4) ||
    (chain[0] === "world" && chain[2] === "state" && chain.length === 4) ||
    (chain[0] === "world" && chain[2] === "fsm" && chain[3] === "context" && chain.length === 5) ||
    ((getKnownFunctionScopeCategory(scope, chain[0]!) === "entity" ||
      getKnownFunctionScopeCategory(scope, chain[0]!) === "runtimeObject") &&
      ((chain[1] === "state" && chain.length === 3) ||
        (chain[1] === "fsm" && chain[2] === "context" && chain.length === 4)))
  );
};

const getValidatedStateMutationTargetInfo = (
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
      storeKind: "state",
      entityName: currentEntityName,
      stateKey: chain[2],
    };
  }

  if (chain[0] === "self" && chain[1] === "fsm" && chain[2] === "context") {
    return {
      storeKind: "fsm-context",
      entityName: currentEntityName,
      stateKey: chain[3],
    };
  }

  if (chain[0] === "world" && chain[2] === "state") {
    return {
      storeKind: "state",
      entityName: chain[1],
      stateKey: chain[3],
    };
  }

  if (chain[0] === "world" && chain[2] === "fsm" && chain[3] === "context") {
    return {
      storeKind: "fsm-context",
      entityName: chain[1],
      stateKey: chain[4],
    };
  }

  if (
    (getKnownFunctionScopeCategory(scope, chain[0]!) === "entity" ||
      getKnownFunctionScopeCategory(scope, chain[0]!) === "runtimeObject") &&
    (chain[1] === "state" || (chain[1] === "fsm" && chain[2] === "context"))
  ) {
    return {
      storeKind: chain[1] === "state" ? "state" : "fsm-context",
      entityName: chain[0]!,
      stateKey: chain[1] === "state" ? chain[2] : chain[3],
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
  if (
    !Node.isPropertyAccessExpression(expression) ||
    expression.getName() === "state" ||
    expression.getName() === "context"
  ) {
    return null;
  }

  const storeAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(storeAccess)) {
    return null;
  }
  const fsmTarget =
    storeAccess.getName() === "context" &&
    Node.isPropertyAccessExpression(storeAccess.getExpression())
      ? (storeAccess.getExpression() as PropertyAccessExpression)
      : null;
  const storeKind =
    storeAccess.getName() === "state"
      ? "state"
      : fsmTarget?.getNameNode().getText() === "fsm"
        ? "fsm-context"
        : null;
  if (!storeKind) {
    return null;
  }
  const itemAccess =
    storeKind === "state"
      ? storeAccess.getExpression()
      : (storeAccess.getExpression() as PropertyAccessExpression).getExpression();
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
    storeKind,
    entityName: chain[1]!,
    stateKey: expression.getName(),
  };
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
    const parsedObservableSubscription = parseObservableSubscription(expression);
    if (parsedObservableSubscription) {
      validateObservableSubscription(
        systemPath,
        parsedObservableSubscription,
        ctx,
        scope,
        currentEntityName,
      );
      return;
    }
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
  if (helperName === "query" || helperName === "queryChanges" || helperName === "overlapChanges") {
    validateQueryLikeHelperCall(
      systemPath,
      helperName as "query" | "queryChanges" | "overlapChanges",
      expression,
      ctx,
      scope,
      currentEntityName,
    );
    return;
  }

  if (helperName === "fromEvent") {
    validateFromEventHelperCall(systemPath, expression, ctx);
    return;
  }

  if (helperName === "from") {
    validateFromHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "destroyed") {
    validateDestroyedHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "combineLatest") {
    validateComposableSourceHelperCall(
      systemPath,
      "combineLatest",
      expression,
      ctx,
      scope,
      currentEntityName,
    );
    return;
  }

  if (
    (helperName === "filter" ||
      helperName === "map" ||
      helperName === "concatMap" ||
      helperName === "shareLatest" ||
      helperName === "debounceTime" ||
      helperName === "distinctUntilChanged") &&
    isInsideObservablePipeContext(expression)
  ) {
    return;
  }

  if (
    helperName === "transition" ||
    helperName === "sendState" ||
    helperName === "sendStateSync" ||
    helperName === "currentState" ||
    helperName === "stateChanges" ||
    helperName === "matchesState"
  ) {
    validateStateMachineHelperCall(
      systemPath,
      helperName,
      expression,
      ctx,
      scope,
      currentEntityName,
    );
    return;
  }

  if (helperName === "destroy") {
    validateDestroyHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "spawn") {
    validateSpawnHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "moveTo") {
    validateMoveToHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (helperName === "claimEntity") {
    validateClaimEntityHelperCall(systemPath, expression, ctx, scope, currentEntityName);
    return;
  }

  if (
    helperName === "take" ||
    helperName === "filter" ||
    helperName === "concatMap" ||
    helperName === "shareLatest" ||
    helperName === "delay" ||
    helperName === "tap"
  ) {
    validateObservableOperatorHelperCall(
      systemPath,
      helperName as "take" | "filter" | "concatMap" | "shareLatest" | "delay" | "tap",
      expression,
      ctx,
      scope,
      currentEntityName,
    );
    return;
  }

  if (helperName === "render") {
    validateRenderHelperCall(systemPath, expression, ctx, scope, currentEntityName);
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

type ResolvedFsmTargetInfo = {
  entityName: string;
  stateNames: Set<string>;
  eventNames: Set<string>;
  contextFields: Map<string, StateFieldCategory>;
};

function validateDestroyedHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  if (!isInsideObserveSourceContext(expression)) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.destroyed can currently only be used as an observable source.`,
    );
    return;
  }

  const args = expression.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(ctx, expression, `${systemPath}.destroyed must receive exactly 1 argument.`);
    return;
  }

  const targetArg = args[0];
  if (!targetArg || !Node.isExpression(targetArg)) {
    return;
  }

  const targetCategory = inferExpressionCategory(systemPath, targetArg, ctx, {
    scope: parentScope,
    currentEntityName,
  }).category;
  if (isCategoryMismatch(["structured", "entity", "runtimeObject", "entityRef"], targetCategory)) {
    pushDiagnostic(
      ctx,
      targetArg,
      `${systemPath}.destroyed argument 1 must be structured, entity, entityRef, or runtimeObject.`,
    );
  }
  validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);
}

function validateDestroyHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  if (args.length < 1 || args.length > 2) {
    pushDiagnostic(ctx, expression, `${systemPath}.destroy must receive 1 or 2 arguments.`);
    return;
  }

  const targetArg = args[0];
  if (targetArg && Node.isExpression(targetArg)) {
    const category = inferExpressionCategory(systemPath, targetArg, ctx, {
      scope: parentScope,
      currentEntityName,
    }).category;
    if (isCategoryMismatch(["entity", "runtimeObject", "entityRef"], category)) {
      pushDiagnostic(
        ctx,
        targetArg,
        `${systemPath}.destroy argument 1 must be entity, entityRef, or runtimeObject.`,
      );
    }
    validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);
  }

  const optionsArg = args[1];
  if (!optionsArg) {
    return;
  }
  if (!Node.isObjectLiteralExpression(optionsArg)) {
    pushDiagnostic(ctx, optionsArg, `${systemPath}.destroy argument 2 must be an object literal.`);
    return;
  }

  for (const property of optionsArg.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      pushDiagnostic(
        ctx,
        property,
        `${systemPath}.destroy argument 2 must use plain property assignments only.`,
      );
      continue;
    }

    if (property.getName() !== "destroyerId") {
      pushDiagnostic(
        ctx,
        property,
        `${systemPath}.destroy argument 2 only supports the "destroyerId" field.`,
      );
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer) {
      continue;
    }
    const category = inferExpressionCategory(systemPath, initializer, ctx, {
      scope: parentScope,
      currentEntityName,
    }).category;
    if (isCategoryMismatch(["entity", "runtimeObject", "entityRef"], category)) {
      pushDiagnostic(
        ctx,
        initializer,
        `${systemPath}.destroy argument 2.destroyerId must be entity, entityRef, or runtimeObject.`,
      );
    }
  }
}

function validateStateMachineHelperCall(
  systemPath: string,
  helperName:
    | "transition"
    | "sendState"
    | "sendStateSync"
    | "currentState"
    | "stateChanges"
    | "matchesState",
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  const expectedArgCounts =
    helperName === "transition"
      ? [1, 2]
      : helperName === "sendState" || helperName === "sendStateSync"
        ? [2, 3]
        : helperName === "matchesState"
          ? [2, 2]
          : [1, 1];
  if (args.length < expectedArgCounts[0] || args.length > expectedArgCounts[1]) {
    pushDiagnostic(
      ctx,
      expression,
      expectedArgCounts[0] === expectedArgCounts[1]
        ? `${systemPath}.${helperName} must receive exactly ${expectedArgCounts[0]} arguments.`
        : `${systemPath}.${helperName} must receive ${expectedArgCounts[0]} or ${expectedArgCounts[1]} arguments.`,
    );
    return;
  }

  const targetInfo =
    helperName === "transition"
      ? resolveSelfFsmTargetInfo(ctx, currentEntityName)
      : resolveFsmTargetInfoFromExpression(args[0], ctx, currentEntityName);
  const targetLabel =
    helperName === "transition"
      ? currentEntityName
      : args[0] && Node.isExpression(args[0])
        ? args[0].getText()
        : helperName;

  if (!targetInfo) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.${helperName} target must resolve to an entity with a declared fsm.`,
    );
    return;
  }

  if (helperName === "currentState" || helperName === "stateChanges") {
    if (args[0] && Node.isExpression(args[0])) {
      validateExpression(systemPath, args[0], ctx, parentScope, currentEntityName);
    }
    return;
  }

  if (helperName === "matchesState") {
    const stateArg = args[1];
    if (args[0] && Node.isExpression(args[0])) {
      validateExpression(systemPath, args[0], ctx, parentScope, currentEntityName);
    }
    validateFsmStateLiteral(systemPath, `${helperName} state`, stateArg, targetInfo, ctx);
    return;
  }

  const eventArg = helperName === "transition" ? args[0] : args[1];
  validateFsmEventLiteral(systemPath, `${helperName} event`, eventArg, targetInfo, ctx);

  const payloadArg = helperName === "transition" ? args[1] : args[2];
  validateFsmPayloadLiteral(
    systemPath,
    `${helperName} payload for ${targetLabel}`,
    payloadArg,
    targetInfo,
    ctx,
    parentScope,
    currentEntityName,
  );

  if (helperName !== "transition" && args[0] && Node.isExpression(args[0])) {
    validateExpression(systemPath, args[0], ctx, parentScope, currentEntityName);
  }
}

function validateFsmEventLiteral(
  systemPath: string,
  label: string,
  arg: import("ts-morph").Node | undefined,
  targetInfo: ResolvedFsmTargetInfo,
  ctx: ValidationCtx,
): void {
  if (!arg || (!Node.isStringLiteral(arg) && !Node.isNoSubstitutionTemplateLiteral(arg))) {
    pushDiagnostic(ctx, arg ?? ctx.sourceFile, `${systemPath}.${label} must be a string literal.`);
    return;
  }

  const eventName = arg.getLiteralText();
  if (!targetInfo.eventNames.has(eventName)) {
    pushDiagnostic(
      ctx,
      arg,
      `${systemPath}.${label} references undeclared event "${eventName}" on ${targetInfo.entityName}.`,
    );
  }
}

function validateFsmStateLiteral(
  systemPath: string,
  label: string,
  arg: import("ts-morph").Node | undefined,
  targetInfo: ResolvedFsmTargetInfo,
  ctx: ValidationCtx,
): void {
  if (!arg || (!Node.isStringLiteral(arg) && !Node.isNoSubstitutionTemplateLiteral(arg))) {
    pushDiagnostic(ctx, arg ?? ctx.sourceFile, `${systemPath}.${label} must be a string literal.`);
    return;
  }

  const stateName = arg.getLiteralText();
  if (!targetInfo.stateNames.has(stateName)) {
    pushDiagnostic(
      ctx,
      arg,
      `${systemPath}.${label} references undeclared state "${stateName}" on ${targetInfo.entityName}.`,
    );
  }
}

function validateFsmPayloadLiteral(
  systemPath: string,
  label: string,
  arg: import("ts-morph").Node | undefined,
  targetInfo: ResolvedFsmTargetInfo,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
): void {
  if (!arg) {
    return;
  }
  if (!Node.isObjectLiteralExpression(arg)) {
    pushDiagnostic(ctx, arg, `${systemPath}.${label} must be an object literal.`);
    return;
  }

  for (const property of arg.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      pushDiagnostic(
        ctx,
        property,
        `${systemPath}.${label} must use plain property assignments only.`,
      );
      continue;
    }

    const fieldName = property.getName();
    const expectedCategory = targetInfo.contextFields.get(fieldName);
    if (!expectedCategory) {
      pushDiagnostic(
        ctx,
        property,
        `${systemPath}.${label} references undeclared fsm.context field "${fieldName}" on ${targetInfo.entityName}.`,
      );
      continue;
    }

    const initializer = property.getInitializer();
    if (!initializer) {
      continue;
    }
    validateExpectedExpressionCategory(
      systemPath,
      `${targetInfo.entityName}.fsm.context.${fieldName}`,
      initializer,
      expectedCategory,
      ctx,
      { scope, currentEntityName },
    );
  }
}

function resolveSelfFsmTargetInfo(
  ctx: ValidationCtx,
  currentEntityName: string,
): ResolvedFsmTargetInfo | null {
  const entityInfo = ctx.analysis.entitiesByName.get(currentEntityName);
  if (!entityInfo || entityInfo.fsmStateNames.size === 0) {
    return null;
  }
  return {
    entityName: currentEntityName,
    stateNames: entityInfo.fsmStateNames,
    eventNames: entityInfo.fsmEventNames,
    contextFields: entityInfo.fsmContextFields,
  };
}

function resolveFsmTargetInfoFromExpression(
  expression: import("ts-morph").Node | undefined,
  ctx: ValidationCtx,
  currentEntityName: string,
): ResolvedFsmTargetInfo | null {
  if (!expression || !Node.isExpression(expression)) {
    return null;
  }

  if (Node.isIdentifier(expression) && expression.getText() === "self") {
    return resolveSelfFsmTargetInfo(ctx, currentEntityName);
  }

  if (Node.isPropertyAccessExpression(expression)) {
    const chain = getPropertyAccessChain(expression);
    if (chain?.[0] === "self" && chain[1] === "parent" && chain.length === 2) {
      const parentName = ctx.analysis.entitiesByName.get(currentEntityName)?.parentName;
      const entityInfo = parentName ? ctx.analysis.entitiesByName.get(parentName) : undefined;
      if (entityInfo && entityInfo.fsmStateNames.size > 0) {
        return {
          entityName: parentName!,
          stateNames: entityInfo.fsmStateNames,
          eventNames: entityInfo.fsmEventNames,
          contextFields: entityInfo.fsmContextFields,
        };
      }
    }
    if (chain?.[0] === "world" && chain.length === 2) {
      const entityInfo = ctx.analysis.entitiesByName.get(chain[1]!);
      if (entityInfo && entityInfo.fsmStateNames.size > 0) {
        return {
          entityName: chain[1]!,
          stateNames: entityInfo.fsmStateNames,
          eventNames: entityInfo.fsmEventNames,
          contextFields: entityInfo.fsmContextFields,
        };
      }
    }
  }

  if (Node.isElementAccessExpression(expression)) {
    const collectionTarget = expression.getExpression();
    if (Node.isPropertyAccessExpression(collectionTarget)) {
      const chain = getPropertyAccessChain(collectionTarget);
      if (chain?.[0] === "world" && chain.length === 2) {
        const collectionInfo = ctx.analysis.collectionsByName.get(chain[1]!);
        if (collectionInfo && collectionInfo.itemFsmStateNames.size > 0) {
          return {
            entityName: chain[1]!,
            stateNames: collectionInfo.itemFsmStateNames,
            eventNames: collectionInfo.itemFsmEventNames,
            contextFields: collectionInfo.itemFsmContextFields,
          };
        }
      }
    }
  }

  if (Node.isIdentifier(expression)) {
    const declaration = findNearestLocalVariableDeclaration(expression, expression.getText());
    if (!declaration) {
      return null;
    }
    const initializer = declaration.getInitializer();
    if (!initializer || !Node.isExpression(initializer)) {
      return null;
    }
    return resolveFsmTargetInfoFromExpression(initializer, ctx, currentEntityName);
  }

  return null;
}

function validateFromEventHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
): void {
  if (
    !isInsideObserveSourceContext(expression) &&
    !isInsideObservableLocalInitializerContext(expression)
  ) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.fromEvent can currently only be used as an observable source.`,
    );
    return;
  }

  const args = expression.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(ctx, expression, `${systemPath}.fromEvent must receive exactly 1 argument.`);
    return;
  }

  const typeArg = args[0];
  if (
    !typeArg ||
    (!Node.isStringLiteral(typeArg) && !Node.isNoSubstitutionTemplateLiteral(typeArg))
  ) {
    pushDiagnostic(
      ctx,
      typeArg ?? expression,
      `${systemPath}.fromEvent argument 1 must be a string literal event name.`,
    );
    return;
  }

  const eventName = typeArg.getLiteralText();
  if (
    eventName !== "pointerdown" &&
    eventName !== "pointerup" &&
    eventName !== "pointermove" &&
    eventName !== "keydown" &&
    eventName !== "keyup"
  ) {
    pushDiagnostic(
      ctx,
      typeArg,
      `${systemPath}.fromEvent currently supports "pointerdown", "pointerup", "pointermove", "keydown", and "keyup" only.`,
    );
  }
}

function validateFromHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  if (
    !isInsideObserveSourceContext(expression) &&
    !isInsideObservableLocalInitializerContext(expression)
  ) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.from can currently only be used as an observable source.`,
    );
    return;
  }

  const args = expression.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(ctx, expression, `${systemPath}.from must receive exactly 1 argument.`);
    return;
  }

  const sourceArg = args[0];
  if (!sourceArg || !Node.isExpression(sourceArg)) {
    return;
  }

  const category = inferExpressionCategory(systemPath, sourceArg, ctx, {
    scope: parentScope,
    currentEntityName,
  }).category;
  if (isCategoryMismatch("structured", category)) {
    pushDiagnostic(ctx, sourceArg, `${systemPath}.from argument 1 must be structured.`);
  }
  validateExpression(systemPath, sourceArg, ctx, parentScope, currentEntityName);
}

function validateComposableSourceHelperCall(
  systemPath: string,
  helperName: "combineLatest",
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  if (
    !isInsideObserveSourceContext(expression) &&
    !isInsideObservableLocalInitializerContext(expression)
  ) {
    pushDiagnostic(
      ctx,
      expression,
      `${systemPath}.${helperName} can currently only be used as an observable source.`,
    );
    return;
  }

  const args = expression.getArguments();
  if (helperName === "combineLatest") {
    if (args.length < 2) {
      pushDiagnostic(
        ctx,
        expression,
        `${systemPath}.combineLatest must receive at least 2 arguments.`,
      );
      return;
    }
    for (const arg of args) {
      if (!Node.isExpression(arg)) {
        continue;
      }
      if (!isComposableObserveSourceExpression(arg)) {
        pushDiagnostic(
          ctx,
          arg,
          `${systemPath}.combineLatest arguments must be observable-compatible sources.`,
        );
      }
      validateExpression(systemPath, arg, ctx, parentScope, currentEntityName);
    }
    return;
  }
}

function isComposableObserveSourceExpression(expression: Expression): boolean {
  const parsedObservablePipe = parseObservablePipeExpression(expression);
  if (parsedObservablePipe) {
    return (
      isComposableObserveSourceExpression(parsedObservablePipe.source) &&
      parsedObservablePipe.operators.every((operator) => {
        const callee = operator.getExpression();
        return (
          Node.isIdentifier(callee) &&
          (callee.getText() === "filter" ||
            callee.getText() === "map" ||
            callee.getText() === "concatMap" ||
            callee.getText() === "shareLatest" ||
            callee.getText() === "debounceTime" ||
            callee.getText() === "distinctUntilChanged")
        );
      })
    );
  }

  if (Node.isIdentifier(expression)) {
    const initializer = resolveObservableIdentifierInitializer(expression);
    return initializer ? isComposableObserveSourceExpression(initializer) : false;
  }

  if (
    Node.isPropertyAccessExpression(expression) &&
    (expression.getText().includes(".state.") || expression.getText().includes(".fsm.context."))
  ) {
    return true;
  }

  if (!Node.isCallExpression(expression) || !Node.isIdentifier(expression.getExpression())) {
    return false;
  }

  const helperName = expression.getExpression().getText();
  if (
    helperName === "currentState" ||
    helperName === "stateChanges" ||
    helperName === "matchesState" ||
    helperName === "frame" ||
    helperName === "tween" ||
    helperName === "timer" ||
    helperName === "interval" ||
    helperName === "from" ||
    helperName === "fromEvent" ||
    helperName === "destroyed" ||
    helperName === "overlap" ||
    helperName === "overlapChanges" ||
    helperName === "query" ||
    helperName === "queryChanges"
  ) {
    return true;
  }

  if (helperName === "combineLatest") {
    return (
      expression.getArguments().length >= 2 &&
      expression.getArguments().every((arg) => {
        return Node.isExpression(arg) && isComposableObserveSourceExpression(arg);
      })
    );
  }

  return false;
}

function isInsideObserveSourceContext(expression: CallExpression): boolean {
  let current: Node = expression;
  while (true) {
    const parent = current.getParent();
    if (!parent) {
      return false;
    }

    if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === current) {
      current = parent;
      continue;
    }

    if (
      Node.isCallExpression(parent) &&
      (parent.getArguments().some((arg) => arg === current) || parent.getExpression() === current)
    ) {
      if (parseObservableSubscription(parent)) {
        return true;
      }
      if (parseObservablePipeExpression(parent)) {
        current = parent;
        continue;
      }
      if (
        Node.isIdentifier(parent.getExpression()) &&
        parent.getExpression().getText() === "observe" &&
        parent.getArguments()[0] === current
      ) {
        return true;
      }
      current = parent;
      continue;
    }

    return false;
  }
}

function isInsideObservablePipeContext(expression: CallExpression): boolean {
  const parent = expression.getParent();
  return (
    Node.isCallExpression(parent) &&
    parseObservablePipeExpression(parent) !== null &&
    parent.getArguments().some((arg) => arg === expression)
  );
}

function isInsideObservableLocalInitializerContext(expression: CallExpression): boolean {
  const declaration = expression.getFirstAncestor(Node.isVariableDeclaration);
  if (!declaration) {
    return false;
  }
  const initializer = declaration.getInitializer();
  return (
    initializer === expression ||
    (initializer != null && initializer.getDescendants().includes(expression))
  );
}

function validateQueryLikeHelperCall(
  systemPath: string,
  helperName: "query" | "queryChanges" | "overlapChanges",
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  const expectedMaxArgs = helperName === "overlapChanges" ? 1 : 2;
  if (args.length < 1 || args.length > expectedMaxArgs) {
    pushDiagnostic(
      ctx,
      expression,
      expectedMaxArgs === 1
        ? `${systemPath}.${helperName} must receive exactly 1 argument.`
        : `${systemPath}.${helperName} must receive 1 or 2 arguments.`,
    );
    return;
  }

  const targetArg = args[0];
  if (!targetArg || !Node.isExpression(targetArg)) {
    return;
  }

  const targetCategory = inferExpressionCategory(systemPath, targetArg, ctx, {
    scope: parentScope,
    currentEntityName,
  }).category;
  const expectedTargetCategories =
    helperName === "overlapChanges"
      ? (["entity", "runtimeObject", "entityRef"] as const)
      : (["structured", "runtimeObject"] as const);
  if (isCategoryMismatch(expectedTargetCategories, targetCategory)) {
    pushDiagnostic(
      ctx,
      targetArg,
      helperName === "overlapChanges"
        ? `${systemPath}.${helperName} argument 1 must be entity, entityRef, or runtimeObject.`
        : `${systemPath}.${helperName} argument 1 must be structured or a runtimeObject.`,
    );
  }
  validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);

  if (helperName === "overlapChanges") {
    return;
  }

  const predicateArg = args[1];
  if (!predicateArg) {
    return;
  }
  if (!Node.isArrowFunction(predicateArg) && !Node.isFunctionExpression(predicateArg)) {
    pushDiagnostic(
      ctx,
      predicateArg,
      `${systemPath}.${helperName} argument 2 must be a function predicate.`,
    );
    return;
  }

  if (predicateArg.isAsync()) {
    pushDiagnostic(ctx, predicateArg, `${systemPath}.${helperName} predicates cannot be async.`);
  }

  if (predicateArg.getFirstChildByKind(SyntaxKind.AsteriskToken)) {
    pushDiagnostic(
      ctx,
      predicateArg,
      `${systemPath}.${helperName} predicates cannot be generators.`,
    );
  }

  const params = predicateArg.getParameters();
  if (params.length !== 1) {
    pushDiagnostic(
      ctx,
      predicateArg,
      `${systemPath}.${helperName} predicates must declare exactly 1 parameter.`,
    );
    return;
  }

  const body = predicateArg.getBody();
  if (!body || !Node.isExpression(body)) {
    pushDiagnostic(
      ctx,
      predicateArg,
      `${systemPath}.${helperName} predicates must use an expression body.`,
    );
    return;
  }

  const predicateScope = createFunctionScope(parentScope);
  declareFunctionScopeBinding(
    predicateScope,
    params[0]!.getName(),
    inferQueryValueCategory(systemPath, targetArg, ctx, parentScope, currentEntityName),
  );
  validateExpectedExpressionCategory(systemPath, helperName, body, "boolean", ctx, {
    scope: predicateScope,
    currentEntityName,
  });
  validateExpression(systemPath, body, ctx, predicateScope, currentEntityName);
}

function inferQueryValueCategory(
  systemPath: string,
  targetArg: Expression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
): import("./expression").ExpressionCategory {
  const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
    scope,
    currentEntityName,
  }).category;
  if (inferred === "runtimeObject") {
    return "runtimeObject";
  }

  if (Node.isPropertyAccessExpression(targetArg)) {
    const chain = getPropertyAccessChain(targetArg);
    if (
      chain &&
      chain[0] === "world" &&
      chain.length === 2 &&
      ctx.analysis.collectionNames.has(chain[1]!)
    ) {
      return "runtimeObject";
    }
  }

  return "unknown";
}

function validateObservableOperatorChain(
  systemPath: string,
  source: Expression,
  operators: readonly CallExpression[],
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
): void {
  if (!isComposableObserveSourceExpression(source)) {
    pushDiagnostic(
      ctx,
      source,
      `${systemPath}.subscribe source must be an observable-compatible source.`,
    );
  }
  validateExpression(systemPath, source, ctx, scope, currentEntityName);

  let valueCategory: import("./expression").ExpressionCategory = "structured";
  for (const operator of operators) {
    const callee = operator.getExpression();
    if (!Node.isIdentifier(callee)) {
      continue;
    }
    const operatorName = callee.getText();
    if (operatorName === "filter") {
      validateObservableFilterOperatorCall(
        systemPath,
        operator,
        ctx,
        scope,
        currentEntityName,
        valueCategory,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "map") {
      const [mapperArg] = operator.getArguments();
      if (
        !mapperArg ||
        (!Node.isArrowFunction(mapperArg) && !Node.isFunctionExpression(mapperArg))
      ) {
        pushDiagnostic(
          ctx,
          operator,
          `${systemPath}.pipe map must receive exactly 1 function argument.`,
        );
        continue;
      }
      validateObservableStepFunction(
        systemPath,
        mapperArg,
        ctx,
        scope,
        currentEntityName,
        valueCategory,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "concatMap") {
      const [mapperArg] = operator.getArguments();
      if (
        !mapperArg ||
        (!Node.isArrowFunction(mapperArg) && !Node.isFunctionExpression(mapperArg))
      ) {
        pushDiagnostic(
          ctx,
          operator,
          `${systemPath}.pipe concatMap must receive exactly 1 function argument.`,
        );
        continue;
      }
      validateObservableConcatMapOperatorCall(
        systemPath,
        mapperArg,
        ctx,
        scope,
        currentEntityName,
        valueCategory,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "shareLatest") {
      if (operator.getArguments().length !== 0) {
        pushDiagnostic(ctx, operator, `${systemPath}.pipe shareLatest must not receive arguments.`);
      }
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "take") {
      validateObservableOperatorHelperCall(
        systemPath,
        "take",
        operator,
        ctx,
        scope,
        currentEntityName,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "delay") {
      validateObservableOperatorHelperCall(
        systemPath,
        "delay",
        operator,
        ctx,
        scope,
        currentEntityName,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "tap") {
      const [stepArg] = operator.getArguments();
      if (!stepArg || (!Node.isArrowFunction(stepArg) && !Node.isFunctionExpression(stepArg))) {
        pushDiagnostic(
          ctx,
          operator,
          `${systemPath}.pipe tap must receive exactly 1 function argument.`,
        );
        continue;
      }
      validateObservableStepFunction(
        systemPath,
        stepArg,
        ctx,
        scope,
        currentEntityName,
        valueCategory,
      );
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "debounceTime") {
      const [delayArg] = operator.getArguments();
      if (!delayArg || !Node.isExpression(delayArg)) {
        pushDiagnostic(
          ctx,
          operator,
          `${systemPath}.pipe debounceTime must receive exactly 1 argument.`,
        );
        continue;
      }
      const category = inferExpressionCategory(systemPath, delayArg, ctx, {
        scope,
        currentEntityName,
      }).category;
      if (isCategoryMismatch("scalar", category)) {
        pushDiagnostic(
          ctx,
          delayArg,
          `${systemPath}.pipe debounceTime argument 1 must be "scalar".`,
        );
      }
      validateExpression(systemPath, delayArg, ctx, scope, currentEntityName);
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    if (operatorName === "distinctUntilChanged") {
      if (operator.getArguments().length !== 0) {
        pushDiagnostic(
          ctx,
          operator,
          `${systemPath}.pipe distinctUntilChanged must not receive arguments.`,
        );
      }
      valueCategory = advanceObservableValueCategory(valueCategory, operatorName);
      continue;
    }

    pushDiagnostic(
      ctx,
      operator,
      `${systemPath}.pipe ${operatorName} is not allowed in observable sources.`,
    );
  }
}

function validateObservableSubscription(
  systemPath: string,
  subscription: Exclude<ReturnType<typeof parseObservableSubscription>, null>,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  if (!/\.fsm\.onEnter\./.test(systemPath) && !/\.onStart\./.test(systemPath)) {
    pushDiagnostic(
      ctx,
      subscription.subscribeCall,
      `${systemPath}.subscribe can only be used inside fsm.onEnter state lifecycle hooks or onStart setup hooks.`,
    );
    return;
  }

  if (subscription.operators.length > 0) {
    validateObservableOperatorChain(
      systemPath,
      subscription.source,
      subscription.operators,
      ctx,
      parentScope,
      currentEntityName,
    );
  } else if (!isComposableObserveSourceExpression(subscription.source)) {
    const sourceCategory = inferExpressionCategory(systemPath, subscription.source, ctx, {
      scope: parentScope,
      currentEntityName,
    }).category;
    if (isCategoryMismatch("raycastHits", sourceCategory)) {
      pushDiagnostic(
        ctx,
        subscription.source,
        `${systemPath}.subscribe source must currently be a raycast(...) source, a destroyed(...) source, an observable source, direct state access, currentState(...), stateChanges(...), or matchesState(...).`,
      );
    }
  }

  const sourceCategory = inferExpressionCategory(systemPath, subscription.source, ctx, {
    scope: parentScope,
    currentEntityName,
  }).category;
  const params = subscription.callback.getParameters();
  if (subscription.callback.isAsync()) {
    pushDiagnostic(
      ctx,
      subscription.callback,
      `${systemPath}.subscribe callbacks cannot be async.`,
    );
  }
  if (subscription.callback.getFirstChildByKind(SyntaxKind.AsteriskToken)) {
    pushDiagnostic(
      ctx,
      subscription.callback,
      `${systemPath}.subscribe callbacks cannot be generators.`,
    );
  }
  if (params.length !== 1) {
    pushDiagnostic(
      ctx,
      subscription.callback,
      `${systemPath}.subscribe callbacks must declare exactly 1 parameter.`,
    );
    return;
  }
  const observeScope = createFunctionScope(parentScope);
  declareFunctionScopeBinding(observeScope, params[0]!.getName(), sourceCategory);
  validateFunctionBodyWithScope(
    systemPath,
    subscription.callback,
    ctx,
    observeScope,
    currentEntityName,
  );
}

function validateObservableStepFunction(
  systemPath: string,
  fn: ArrowFunction | FunctionExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
  valueCategory: import("./expression").ExpressionCategory,
): void {
  if (fn.isAsync()) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks cannot be async.`);
  }

  if (fn.getFirstChildByKind(SyntaxKind.AsteriskToken)) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks cannot be generators.`);
  }

  const params = fn.getParameters();
  if (params.length !== 1) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks must declare exactly 1 parameter.`);
    return;
  }

  const paramName = params[0]!.getName();
  const scope = createFunctionScope(parentScope);
  declareFunctionScopeBinding(scope, paramName, valueCategory);
  validateFunctionBodyWithScope(systemPath, fn, ctx, scope, currentEntityName);
}

function advanceObservableValueCategory(
  valueCategory: import("./expression").ExpressionCategory,
  operatorName: string,
): import("./expression").ExpressionCategory {
  if (operatorName === "take" && valueCategory === "raycastHits") {
    return "raycastHit";
  }
  if (operatorName === "map") {
    return "unknown";
  }
  if (operatorName === "concatMap") {
    return "unknown";
  }
  if (operatorName === "shareLatest") {
    return valueCategory;
  }
  return valueCategory;
}

function validateObservableFilterOperatorCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
  valueCategory: import("./expression").ExpressionCategory,
): void {
  const args = expression.getArguments();
  if (args.length !== 1) {
    pushDiagnostic(ctx, expression, `${systemPath}.pipe filter must receive exactly 1 argument.`);
    return;
  }

  const [predicateArg] = args;
  if (
    !predicateArg ||
    (!Node.isArrowFunction(predicateArg) && !Node.isFunctionExpression(predicateArg))
  ) {
    pushDiagnostic(ctx, expression, `${systemPath}.pipe filter must receive a predicate function.`);
    return;
  }

  validateObservableStepFunction(
    systemPath,
    predicateArg,
    ctx,
    parentScope,
    currentEntityName,
    valueCategory,
  );
}

function validateObservableOperatorHelperCall(
  systemPath: string,
  helperName: "take" | "filter" | "concatMap" | "shareLatest" | "delay" | "tap",
  expression: CallExpression,
  ctx: ValidationCtx,
  scope: FunctionScope,
  currentEntityName: string,
): void {
  validateObservableOperatorContext(systemPath, helperName, expression, ctx);

  if (helperName === "filter") {
    validateObservableFilterOperatorCall(
      systemPath,
      expression,
      ctx,
      scope,
      currentEntityName,
      "unknown",
    );
    return;
  }

  if (helperName === "tap") {
    const [stepArg] = expression.getArguments();
    if (!stepArg || (!Node.isArrowFunction(stepArg) && !Node.isFunctionExpression(stepArg))) {
      pushDiagnostic(
        ctx,
        expression,
        `${systemPath}.pipe tap must receive exactly 1 function argument.`,
      );
      return;
    }
    validateObservableStepFunction(systemPath, stepArg, ctx, scope, currentEntityName, "unknown");
    return;
  }

  if (helperName === "concatMap") {
    const [stepArg] = expression.getArguments();
    if (!stepArg || (!Node.isArrowFunction(stepArg) && !Node.isFunctionExpression(stepArg))) {
      pushDiagnostic(
        ctx,
        expression,
        `${systemPath}.pipe concatMap must receive exactly 1 function argument.`,
      );
      return;
    }
    validateObservableConcatMapOperatorCall(
      systemPath,
      stepArg,
      ctx,
      scope,
      currentEntityName,
      "unknown",
    );
    return;
  }

  if (helperName === "shareLatest") {
    if (expression.getArguments().length !== 0) {
      pushDiagnostic(ctx, expression, `${systemPath}.pipe shareLatest must not receive arguments.`);
    }
    return;
  }

  const helperSpec = FUNCTION_BODY_HELPER_SPECS[helperName] as FunctionBodyHelperSpec;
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
}

function validateObservableConcatMapOperatorCall(
  systemPath: string,
  fn: ArrowFunction | FunctionExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
  valueCategory: import("./expression").ExpressionCategory,
): void {
  if (fn.isAsync()) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks cannot be async.`);
  }

  if (fn.getFirstChildByKind(SyntaxKind.AsteriskToken)) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks cannot be generators.`);
  }

  const params = fn.getParameters();
  if (params.length !== 1) {
    pushDiagnostic(ctx, fn, `${systemPath}.pipe callbacks must declare exactly 1 parameter.`);
    return;
  }

  const body = fn.getBody();
  if (!body || !Node.isExpression(body)) {
    pushDiagnostic(
      ctx,
      fn,
      `${systemPath}.pipe concatMap callbacks must return an observable source expression directly.`,
    );
    return;
  }

  const scope = createFunctionScope(parentScope);
  declareFunctionScopeBinding(scope, params[0]!.getName(), valueCategory);
  if (!isComposableObserveSourceExpression(body)) {
    pushDiagnostic(
      ctx,
      body,
      `${systemPath}.pipe concatMap callbacks must return an observable-compatible source.`,
    );
  }
  validateExpression(systemPath, body, ctx, scope, currentEntityName);
}

function validateSpawnHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  if (args.length < 1 || args.length > 2) {
    pushDiagnostic(ctx, expression, `${systemPath}.spawn must receive 1 or 2 arguments.`);
    return;
  }

  const targetArg = args[0];
  if (!targetArg || !Node.isExpression(targetArg)) {
    return;
  }

  const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
    scope: parentScope,
    currentEntityName,
  });
  if (isCategoryMismatch("prefab", inferred.category)) {
    pushDiagnostic(ctx, targetArg, `${systemPath}.spawn argument 1 must be a prefab expression.`);
  }
  validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);

  const overridesArg = args[1];
  if (
    overridesArg &&
    Node.isExpression(overridesArg) &&
    inferred.category === "prefab" &&
    Node.isPropertyAccessExpression(targetArg)
  ) {
    const chain = getPropertyAccessChain(targetArg);
    if (chain?.[0] === "prefabs" && chain[1]) {
      validateSpawnOverrideObject(
        `${systemPath}.spawn`,
        overridesArg,
        ctx,
        currentEntityName,
        chain[1],
      );
    }
  }
  if (overridesArg && Node.isExpression(overridesArg)) {
    validateExpression(systemPath, overridesArg, ctx, parentScope, currentEntityName);
  }
}

function validateMoveToHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  if (args.length !== 1 && args.length !== 2) {
    pushDiagnostic(ctx, expression, `${systemPath}.moveTo must receive 1 or 2 arguments.`);
    return;
  }

  if (args.length === 1) {
    const vectorArg = args[0];
    if (vectorArg && Node.isExpression(vectorArg)) {
      validateExpectedExpressionCategory(systemPath, "moveTo", vectorArg, "vector", ctx, {
        scope: parentScope,
        currentEntityName,
      });
      validateExpression(systemPath, vectorArg, ctx, parentScope, currentEntityName);
    }
    return;
  }

  const targetArg = args[0];
  const vectorArg = args[1];
  if (targetArg && Node.isExpression(targetArg)) {
    const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
      scope: parentScope,
      currentEntityName,
    });
    if (isCategoryMismatch(["entity", "runtimeObject", "entityRef"], inferred.category)) {
      pushDiagnostic(
        ctx,
        targetArg,
        `${systemPath}.moveTo argument 1 must be entity, entityRef, or runtimeObject.`,
      );
    }
    validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);
  }
  if (vectorArg && Node.isExpression(vectorArg)) {
    validateExpectedExpressionCategory(systemPath, "moveTo", vectorArg, "vector", ctx, {
      scope: parentScope,
      currentEntityName,
    });
    validateExpression(systemPath, vectorArg, ctx, parentScope, currentEntityName);
  }
}

function validateClaimEntityHelperCall(
  systemPath: string,
  expression: CallExpression,
  ctx: ValidationCtx,
  parentScope: FunctionScope,
  currentEntityName: string,
): void {
  const args = expression.getArguments();
  if (args.length < 1 || args.length > 2) {
    pushDiagnostic(ctx, expression, `${systemPath}.claimEntity must receive 1 or 2 arguments.`);
    return;
  }

  const targetArg = args[0];
  if (!targetArg || !Node.isExpression(targetArg)) {
    return;
  }

  const inferred = inferExpressionCategory(systemPath, targetArg, ctx, {
    scope: parentScope,
    currentEntityName,
  });
  if (isCategoryMismatch(["entity", "entityRef"], inferred.category)) {
    pushDiagnostic(
      ctx,
      targetArg,
      `${systemPath}.claimEntity argument 1 must be an entity expression.`,
    );
  }
  validateExpression(systemPath, targetArg, ctx, parentScope, currentEntityName);

  const channelArg = args[1];
  if (channelArg && Node.isExpression(channelArg)) {
    validateExpectedExpressionCategory(
      systemPath,
      "claimEntity argument 2",
      channelArg,
      "string",
      ctx,
      { scope: parentScope, currentEntityName },
    );
    validateExpression(systemPath, channelArg, ctx, parentScope, currentEntityName);
  }
}

function validateObservableOperatorContext(
  systemPath: string,
  helperName: string,
  expression: CallExpression,
  ctx: ValidationCtx,
): void {
  if (isInsideObservablePipeContext(expression)) {
    return;
  }
  pushDiagnostic(
    ctx,
    expression,
    `${systemPath}.${helperName} can only be used inside an observable .pipe(...) chain.`,
  );
}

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

  let allowedComponentFields: Map<string, Map<string, StateFieldCategory>> | undefined;
  if (Node.isPropertyAccessExpression(targetArg)) {
    const chain = getPropertyAccessChain(targetArg);
    if (chain?.[0] === "prefabs" && chain[1]) {
      allowedComponentFields = ctx.analysis.prefabComponentFieldsByName.get(chain[1]);
    }
  } else if (Node.isIdentifier(targetArg)) {
    allowedComponentFields = ctx.analysis.entitiesByName.get(targetArg.getText())?.componentFields;
  }

  validateComponentOverrideObject(
    `${systemPath}.render`,
    overridesArg,
    ctx,
    currentEntityName,
    allowedComponentFields,
  );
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
