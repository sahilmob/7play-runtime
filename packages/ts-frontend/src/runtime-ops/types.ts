import type {
  ArrowFunction,
  BinaryExpression,
  CallExpression,
  FunctionExpression,
  MethodDeclaration,
  SyntaxKind,
} from "ts-morph";

export type RuntimeHelperName =
  | "log"
  | "moveBy"
  | "moveTo"
  | "rotateBy"
  | "setVolume"
  | "pauseSound"
  | "resumeSound"
  | "toggleSound"
  | "soundController"
  | "playSoundOnce"
  | "destroy"
  | "render"
  | "whileOverlapping";

export type RuntimeFunctionLike = MethodDeclaration | ArrowFunction | FunctionExpression;

export type RuntimeHelperCallOperation = {
  kind: "helper-call";
  helper: RuntimeHelperName;
  call: CallExpression;
};

export type RuntimeStateAssignmentOperation = {
  kind: "state-assignment";
  assignment: BinaryExpression;
  entityName: string;
  stateKey?: string;
  operator: SyntaxKind;
};

export type RuntimeOperation = RuntimeHelperCallOperation | RuntimeStateAssignmentOperation;
