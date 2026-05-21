import { pushDiagnostic } from "@/lib/diagnostics";
import { EventKeys, EVENT_KEY_SET, EVENT_SPECS } from "@/runtime-types";
import { ArrowFunction, CallExpression, Expression, FunctionExpression, Node } from "ts-morph";
import { isKnownEntityReference } from "./access";
import { ValidationCtx } from "./shared";
import { validateSystemFunctionLike } from "./system";

type FunctionLikeEventCallback = ArrowFunction | FunctionExpression;

export const validateEventsObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    return;
  }

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      continue;
    }

    const eventName = property.getName();
    const entryInitializer = property.getInitializer();
    if (!entryInitializer || !Node.isCallExpression(entryInitializer)) {
      continue;
    }

    validateEventHelperCall(entityName, eventName, entryInitializer, ctx);
  }
};

const validateEventHelperCall = (
  entityName: string,
  eventName: string,
  call: CallExpression,
  ctx: ValidationCtx,
) => {
  const callee = call.getExpression();
  if (!Node.isIdentifier(callee)) {
    return;
  }

  const eventKind = callee.getText() as EventKeys;
  if (!EVENT_KEY_SET.has(eventKind)) {
    return;
  }

  const eventSpec = EVENT_SPECS[eventKind];
  const args = call.getArguments();
  const expectedArgCount = eventSpec.targetArgs + eventSpec.callbackArgs;

  if (args.length !== expectedArgCount) {
    return;
  }

  if (eventSpec.targetArgs > 0) {
    for (const targetArg of args.slice(0, eventSpec.targetArgs)) {
      if (!Node.isExpression(targetArg) || !isKnownEntityReference(targetArg, ctx)) {
        pushDiagnostic(
          ctx,
          targetArg,
          `${entityName}.events.${eventName}.${eventKind} must target a known entity binding.`,
        );
      }
    }
  }

  const callbackArg = args.at(-1);
  if (
    !callbackArg ||
    !Node.isExpression(callbackArg) ||
    !isFunctionLikeEventCallback(callbackArg)
  ) {
    return;
  }

  validateSystemFunctionLike(
    `${entityName}.events.${eventName}.${eventKind}`,
    callbackArg,
    ctx,
    entityName,
  );
};

const isFunctionLikeEventCallback = (
  expression: Expression,
): expression is FunctionLikeEventCallback =>
  Node.isArrowFunction(expression) || Node.isFunctionExpression(expression);
