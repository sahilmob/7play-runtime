import { pushDiagnostic } from "@/lib/diagnostics";
import {
  ArrowFunction,
  Expression,
  FunctionExpression,
  MethodDeclaration,
  Node,
  SyntaxKind,
} from "ts-morph";
import { validateFunctionBody } from "./function-body";
import { ValidationCtx } from "./shared";

type FunctionLikeSystem = MethodDeclaration | ArrowFunction | FunctionExpression;

export const validateSystemsObject = (
  containerName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  const ownerEntityPath = containerName.replace(/\.(onStart|onUpdate)$/, "");
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  for (const member of initializer.getProperties()) {
    if (Node.isMethodDeclaration(member)) {
      validateSystemFunctionLike(
        `${containerName}.${member.getName()}`,
        member,
        ctx,
        ownerEntityPath,
      );
      continue;
    }

    if (Node.isPropertyAssignment(member)) {
      const systemName = member.getName();
      const entryInitializer = member.getInitializer();
      if (!entryInitializer || !isFunctionLikeSystem(entryInitializer)) {
        continue;
      }

      validateSystemFunctionLike(
        `${containerName}.${systemName}`,
        entryInitializer,
        ctx,
        ownerEntityPath,
      );
      continue;
    }
  }
};

export const validateSystemFunctionLike = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
  ownerEntityPath: string,
) => {
  let hasSignatureError = false;

  if (fn.isAsync()) {
    hasSignatureError = true;

    pushDiagnostic(
      ctx,
      fn,

      `${systemPath} cannot be async.`,
    );
  }

  if (hasGeneratorMarker(fn)) {
    hasSignatureError = true;

    pushDiagnostic(
      ctx,
      fn,

      `${systemPath} cannot be a generator.`,
    );
  }

  if (hasSignatureError) {
    return;
  }

  if (!validateRequiredFunctionParameters(systemPath, fn, ctx)) {
    return;
  }
  validateFunctionBody(systemPath, fn, ctx, ownerEntityPath);
};

const isFunctionLikeSystem = (
  expression: Expression,
): expression is ArrowFunction | FunctionExpression =>
  Node.isArrowFunction(expression) || Node.isFunctionExpression(expression);

const hasGeneratorMarker = (fn: FunctionLikeSystem): boolean =>
  !!fn.getFirstChildByKind(SyntaxKind.AsteriskToken);

const validateRequiredFunctionParameters = (
  systemPath: string,
  fn: FunctionLikeSystem,
  ctx: ValidationCtx,
): boolean => {
  const parameters = fn.getParameters();
  if (parameters.length !== 2) {
    pushDiagnostic(ctx, fn, `${systemPath} must declare exactly 2 parameters: (self, world).`);
    return false;
  }

  const [selfParam, worldParam] = parameters;
  if (selfParam.getName() !== "self" || worldParam.getName() !== "world") {
    pushDiagnostic(ctx, fn, `${systemPath} parameters must be named exactly (self, world).`);
    return false;
  }

  return true;
};
