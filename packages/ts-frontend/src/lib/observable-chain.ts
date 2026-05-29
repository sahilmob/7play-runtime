import {
  Node,
  type ArrowFunction,
  type CallExpression,
  type Expression,
  type FunctionExpression,
} from "ts-morph";

export const OBSERVABLE_OPERATOR_NAMES = new Set([
  "take",
  "filter",
  "map",
  "concatMap",
  "shareLatest",
  "delay",
  "debounceTime",
  "distinctUntilChanged",
  "tap",
]);

export type ObservableOperatorName =
  | "take"
  | "filter"
  | "map"
  | "concatMap"
  | "shareLatest"
  | "delay"
  | "debounceTime"
  | "distinctUntilChanged"
  | "tap";

export type ParsedObservablePipe = {
  source: Expression;
  operators: CallExpression[];
};

export type ParsedObservableSubscription = ParsedObservablePipe & {
  subscribeCall: CallExpression;
  callback: ArrowFunction | FunctionExpression;
};

export function parseObservablePipeExpression(expression: Expression): ParsedObservablePipe | null {
  if (!Node.isCallExpression(expression)) {
    return null;
  }
  const callee = expression.getExpression();
  if (!Node.isPropertyAccessExpression(callee) || callee.getName() !== "pipe") {
    return null;
  }

  const source = callee.getExpression();
  const operators = expression
    .getArguments()
    .filter(
      (arg): arg is CallExpression =>
        Node.isCallExpression(arg) &&
        Node.isIdentifier(arg.getExpression()) &&
        OBSERVABLE_OPERATOR_NAMES.has(arg.getExpression().getText()),
    );

  if (operators.length !== expression.getArguments().length) {
    return null;
  }

  return {
    source,
    operators,
  };
}

export function parseObservableSubscription(
  expression: CallExpression,
): ParsedObservableSubscription | null {
  const callee = expression.getExpression();
  if (!Node.isPropertyAccessExpression(callee) || callee.getName() !== "subscribe") {
    return null;
  }
  const [callbackArg] = expression.getArguments();
  if (
    !callbackArg ||
    (!Node.isArrowFunction(callbackArg) && !Node.isFunctionExpression(callbackArg))
  ) {
    return null;
  }

  const subscribeTarget = callee.getExpression();
  const parsedPipe = parseObservablePipeExpression(subscribeTarget);
  if (parsedPipe) {
    return {
      ...parsedPipe,
      subscribeCall: expression,
      callback: callbackArg,
    };
  }

  return {
    source: subscribeTarget,
    operators: [],
    subscribeCall: expression,
    callback: callbackArg,
  };
}
