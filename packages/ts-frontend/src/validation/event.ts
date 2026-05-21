import { BuiltinEventSpec, EVENT_KEYS_LIST, EVENT_KEY_SET, EVENT_SPECS } from "@/lib/builtins";
import { createDiagnostic } from "@/lib/diagnostics";
import { EventKeys } from "@/runtime-types";
import {
  ArrowFunction,
  CallExpression,
  Expression,
  FunctionExpression,
  Node,
  PropertyAssignment,
  ts,
} from "ts-morph";
import { isKnownEntityReference } from "./access";
import { reportDuplicatePropertyAssignments, ValidationCtx } from "./shared";
import { validateSystemFunctionLike } from "./system";

type FunctionLikeEventCallback = ArrowFunction | FunctionExpression;

export const validateEventsObject = (
  entityName: string,
  initializer: Expression,
  ctx: ValidationCtx,
) => {
  if (!Node.isObjectLiteralExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events must be an object literal.`,
      ),
    );
    return;
  }

  reportDuplicatePropertyAssignments(initializer, `${entityName}.events`, ctx);
  const seenEventNames = new Set<string>();

  for (const property of initializer.getProperties()) {
    if (!Node.isPropertyAssignment(property)) {
      ctx.diagnostics.push(
        createDiagnostic(
          ctx.sourceFile,
          property,
          ts.DiagnosticCategory.Error,
          1000,
          `${entityName}.events must use plain object properties only.`,
        ),
      );
      continue;
    }

    const eventName = property.getName();
    if (seenEventNames.has(eventName)) {
      continue;
    }
    seenEventNames.add(eventName);

    validateEventEntry(entityName, property, ctx);
  }
};

const validateEventEntry = (
  entityName: string,
  property: PropertyAssignment,
  ctx: ValidationCtx,
) => {
  const eventName = property.getName();
  const initializer = property.getInitializer();

  if (!initializer || !Node.isCallExpression(initializer)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        initializer ?? property,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events.${eventName} must be an event helper call.`,
      ),
    );
    return;
  }

  validateEventHelperCall(entityName, eventName, initializer, ctx);
};

const validateEventHelperCall = (
  entityName: string,
  eventName: string,
  call: CallExpression,
  ctx: ValidationCtx,
) => {
  const callee = call.getExpression();
  if (!Node.isIdentifier(callee)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        callee,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events.${eventName} must call a supported event helper.`,
      ),
    );
    return;
  }

  const eventKind = callee.getText() as EventKeys;
  if (!EVENT_KEY_SET.has(eventKind)) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        callee,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events.${eventName} uses unsupported event helper "${eventKind}". Allowed event helpers: ${EVENT_KEYS_LIST.join(", ")}.`,
      ),
    );
    return;
  }

  const eventSpec = EVENT_SPECS[eventKind] as BuiltinEventSpec;
  const args = call.getArguments();
  const expectedArgCount = eventSpec.targetArgs + eventSpec.callbackArgs;

  if (args.length !== expectedArgCount) {
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        call,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events.${eventName}.${eventKind} must receive exactly ${expectedArgCount} argument${expectedArgCount === 1 ? "" : "s"}.`,
      ),
    );
    return;
  }

  if (eventSpec.targetArgs > 0) {
    for (const targetArg of args.slice(0, eventSpec.targetArgs)) {
      if (!Node.isExpression(targetArg) || !isKnownEntityReference(targetArg, ctx)) {
        ctx.diagnostics.push(
          createDiagnostic(
            ctx.sourceFile,
            targetArg,
            ts.DiagnosticCategory.Error,
            1000,
            `${entityName}.events.${eventName}.${eventKind} must target a known entity binding.`,
          ),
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
    ctx.diagnostics.push(
      createDiagnostic(
        ctx.sourceFile,
        callbackArg ?? call,
        ts.DiagnosticCategory.Error,
        1000,
        `${entityName}.events.${eventName}.${eventKind} must receive a function callback as its last argument.`,
      ),
    );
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
