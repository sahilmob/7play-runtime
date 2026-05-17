import {
  type BooleanExpr,
  type BooleanLiteralExpr,
  type Enter3DEvent,
  type Entity,
  type Exit3DEvent,
  type GenericRefExpr,
  type NotBooleanExpr,
  type Statement,
  type Vec3RefExpr,
} from "@/generated/ast";
import { lower3DStatements } from "@/three-d/lowering/statements";
import { generateSystem } from "./systems";
import type { ThreeJsGenerationCtx } from "./shared";
import type { Lowered3DStatement } from "@/three-d/lowering/types";
import { resolveEntityBinding } from "./shared";

export function generateUpdateEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  switch (event.$type) {
    case "Update3DEvent":
      return generateCallbacks(binding, event.callbacks ?? [], ctx);
    case "Enter3DEvent":
    case "Exit3DEvent":
      return undefined;
    default:
      return undefined;
  }
}

export function generateTouchStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
  options?: {
    omitStatementIndexes?: ReadonlySet<number>;
  },
): string | undefined {
  if (event.$type !== "TouchStart3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx, options);
}

export function generateTouchStartGuardedBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "TouchStart3DEvent") {
    return undefined;
  }

  const lowered = lower3DStatements(event.callbacks, ctx.entity);
  if (lowered.length !== 1) {
    return undefined;
  }

  const [statement] = lowered;
  if (statement.kind !== "if" || statement.elseBranch.length > 0) {
    return undefined;
  }
  if (!matchNegatedSelfStateRef(statement.condition)) {
    return undefined;
  }

  return statement.thenBranch
    .map((nested) =>
      generateSystem(binding, nested, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      }),
    )
    .filter(Boolean)
    .join("\n");
}

export function matchTouchBlockedBySelfBooleanEvent(
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): { blockMember: string; statementIndex: number } | undefined {
  if (event.$type !== "TouchStart3DEvent") {
    return undefined;
  }

  const lowered = lower3DStatements(event.callbacks, ctx.entity);
  for (let statementIndex = 0; statementIndex < lowered.length; statementIndex += 1) {
    const statement = lowered[statementIndex];
    if (statement.kind !== "if" || statement.elseBranch.length > 0) {
      continue;
    }
    const blockMember = matchNegatedSelfStateRef(statement.condition)?.member;
    if (!blockMember) {
      continue;
    }
    return { blockMember, statementIndex };
  }

  return undefined;
}

export function generateDragStartEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
  omitStateBooleanMember?: string,
  omitGovernedFlags?: ReadonlySet<string>,
): string | undefined {
  if (event.$type !== "DragStart3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx, {
    omitSelfStateBooleanAssignment: omitStateBooleanMember
      ? { member: omitStateBooleanMember, value: true }
      : undefined,
    omitFalseAssignmentsToGovernedFlags: omitGovernedFlags,
  });
}

export function generateDragMoveEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): string | undefined {
  if (event.$type !== "DragMove3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx);
}

export function isPointerFollowDragMoveEvent(
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
): boolean {
  if (event.$type !== "DragMove3DEvent" || (event.callbacks?.length ?? 0) !== 1) {
    return false;
  }

  const [statement] = lower3DStatements(event.callbacks, ctx.entity);
  if (!statement || statement.kind !== "moveTo") {
    return false;
  }

  return isPointerVec3Ref(statement);
}

export function generateDragEndEventBody(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
  omitStateBooleanMember?: string,
  omitGovernedFlags?: ReadonlySet<string>,
): string | undefined {
  if (event.$type !== "DragEnd3DEvent") {
    return undefined;
  }

  return generateCallbacks(binding, event.callbacks ?? [], ctx, {
    omitSelfStateBooleanAssignment: omitStateBooleanMember
      ? { member: omitStateBooleanMember, value: false }
      : undefined,
    omitFalseAssignmentsToGovernedFlags: omitGovernedFlags,
  });
}

export function generateOverlapLifecycleRegistration(
  binding: string,
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
  options?: {
    omitStatementIndexes?: ReadonlySet<number>;
  },
): string | undefined {
  switch (event.$type) {
    case "Enter3DEvent": {
      const enterEvent = event as Enter3DEvent;
      const callbackBody = generateCallbacks(binding, enterEvent.callbacks ?? [], ctx, options);
      if (!callbackBody.trim()) {
        return undefined;
      }
      const targetBinding = enterEvent.target.ref
        ? resolveEntityBinding(enterEvent.target.ref as Entity, ctx)
        : enterEvent.target.$refText;
      return `__registerOverlapEnter(${binding}, ${targetBinding}, () => {\n${indent(callbackBody)}\n});`;
    }
    case "Exit3DEvent": {
      const exitEvent = event as Exit3DEvent;
      const callbackBody = generateCallbacks(binding, exitEvent.callbacks ?? [], ctx, options);
      if (!callbackBody.trim()) {
        return undefined;
      }
      const targetBinding = exitEvent.target.ref
        ? resolveEntityBinding(exitEvent.target.ref as Entity, ctx)
        : exitEvent.target.$refText;
      return `__registerOverlapExit(${binding}, ${targetBinding}, () => {\n${indent(callbackBody)}\n});`;
    }
    default:
      return undefined;
  }
}

export function matchOverlapBooleanFlagEnterEvent(
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
):
  | {
      flagMember: string;
      gateEntity: string;
      gateMember: string;
      statementIndex: number;
      target: string;
    }
  | undefined {
  if (event.$type !== "Enter3DEvent") {
    return undefined;
  }

  const lowered = lower3DStatements(event.callbacks, ctx.entity);
  for (let statementIndex = 0; statementIndex < lowered.length; statementIndex += 1) {
    const statement = lowered[statementIndex];
    if (statement.kind !== "if" || statement.elseBranch.length > 0) {
      continue;
    }
    const gate = matchEntityStateRef(statement.condition);
    if (!gate || statement.thenBranch.length !== 1) {
      continue;
    }
    const assignment = statement.thenBranch[0];
    if (
      assignment.kind !== "assignStateMember" ||
      assignment.entity !== undefined ||
      !isBooleanLiteralValue(assignment.value, true)
    ) {
      continue;
    }

    return {
      flagMember: assignment.member,
      gateEntity: gate.entity,
      gateMember: gate.member,
      statementIndex,
      target: (event as Enter3DEvent).target.ref
        ? resolveEntityBinding((event as Enter3DEvent).target.ref as Entity, ctx)
        : (event as Enter3DEvent).target.$refText,
    };
  }

  return undefined;
}

export function matchOverlapBooleanFlagExitEvent(
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
):
  | {
      flagMember: string;
      statementIndex: number;
      target: string;
    }
  | undefined {
  if (event.$type !== "Exit3DEvent") {
    return undefined;
  }

  const lowered = lower3DStatements(event.callbacks, ctx.entity);
  for (let statementIndex = 0; statementIndex < lowered.length; statementIndex += 1) {
    const statement = lowered[statementIndex];
    if (
      statement.kind !== "assignStateMember" ||
      statement.entity !== undefined ||
      !isBooleanLiteralValue(statement.value, false)
    ) {
      continue;
    }

    return {
      flagMember: statement.member,
      statementIndex,
      target: (event as Exit3DEvent).target.ref
        ? resolveEntityBinding((event as Exit3DEvent).target.ref as Entity, ctx)
        : (event as Exit3DEvent).target.$refText,
    };
  }

  return undefined;
}

export function matchSelfDragBooleanStateEvent(
  event: Entity["events"][number],
  ctx: ThreeJsGenerationCtx,
  expected: boolean,
): string | undefined {
  if (
    (expected && event.$type !== "DragStart3DEvent") ||
    (!expected && event.$type !== "DragEnd3DEvent")
  ) {
    return undefined;
  }
  const lowered = lower3DStatements(event.callbacks, ctx.entity);
  const match = lowered.find(
    (statement) =>
      statement.kind === "assignStateMember" &&
      statement.entity === undefined &&
      isBooleanLiteralValue(statement.value, expected),
  );
  return match && match.kind === "assignStateMember" ? match.member : undefined;
}

function generateCallbacks(
  binding: string,
  callbacks: Statement[],
  ctx: ThreeJsGenerationCtx,
  options?: {
    omitStatementIndexes?: ReadonlySet<number>;
    omitSelfStateBooleanAssignment?: { member: string; value: boolean };
    omitFalseAssignmentsToGovernedFlags?: ReadonlySet<string>;
  },
): string {
  return lower3DStatements(callbacks, ctx.entity)
    .filter((_, statementIndex) => !options?.omitStatementIndexes?.has(statementIndex))
    .filter((statement) => {
      const omit = options?.omitSelfStateBooleanAssignment;
      if (
        omit &&
        statement.kind === "assignStateMember" &&
        statement.entity === undefined &&
        statement.member === omit.member &&
        isBooleanLiteralValue(statement.value, omit.value)
      ) {
        return false;
      }
      const governed = options?.omitFalseAssignmentsToGovernedFlags;
      if (
        governed &&
        statement.kind === "assignStateMember" &&
        statement.entity &&
        isBooleanLiteralValue(statement.value, false) &&
        governed.has(`${statement.entity}.${statement.member}`)
      ) {
        return false;
      }
      return true;
    })
    .map((statement) =>
      generateSystem(binding, statement, {
        ...ctx,
        localBindings: new Map(ctx.localBindings),
      }),
    )
    .filter(Boolean)
    .join("\n");
}

function isPointerVec3Ref(statement: Extract<Lowered3DStatement, { kind: "moveTo" }>): boolean {
  const position = statement.position as Vec3RefExpr | undefined;
  return position?.$type === "Vec3RefExpr" && position.target.$refText === "pointer";
}

function matchEntityStateRef(
  condition: BooleanExpr | unknown,
): { entity: string; member: string } | undefined {
  const ref = condition as GenericRefExpr | undefined;
  if (
    ref?.$type !== "GenericRefExpr" ||
    ref.target.$refText === undefined ||
    ref.access.length !== 2
  ) {
    return undefined;
  }
  const first = getPropertyAccessMemberName(ref.access[0]);
  const second = getPropertyAccessMemberName(ref.access[1]);
  if (first !== "state" || !second) {
    return undefined;
  }
  return { entity: ref.target.$refText, member: second };
}

function matchSelfStateRef(condition: BooleanExpr | unknown): { member: string } | undefined {
  const ref = condition as GenericRefExpr | undefined;
  if (ref?.$type !== "GenericRefExpr") {
    return undefined;
  }
  if (ref.target?.$refText === "state" && ref.access.length === 1) {
    const member = getPropertyAccessMemberName(ref.access[0]);
    return member ? { member } : undefined;
  }
  if (ref.target?.$refText !== undefined || ref.access.length !== 2) {
    return undefined;
  }
  const first = getPropertyAccessMemberName(ref.access[0]);
  const second = getPropertyAccessMemberName(ref.access[1]);
  if (first !== "state" || !second) {
    return undefined;
  }
  return { member: second };
}

function matchNegatedSelfStateRef(
  condition: BooleanExpr | unknown,
): { member: string } | undefined {
  const notExpr = condition as NotBooleanExpr | undefined;
  if (notExpr?.$type !== "NotBooleanExpr") {
    return undefined;
  }
  return matchSelfStateRef(notExpr.value);
}

function getPropertyAccessMemberName(access: unknown): string | undefined {
  if (
    access &&
    typeof access === "object" &&
    "$type" in access &&
    (access as { $type?: string }).$type === "PropertyAccess" &&
    "member" in access &&
    access.member &&
    typeof access.member === "object" &&
    "$refText" in access.member &&
    typeof access.member.$refText === "string"
  ) {
    return access.member.$refText;
  }
  return undefined;
}

function isBooleanLiteralValue(value: unknown, expected: boolean): boolean {
  const literal = value as BooleanLiteralExpr | undefined;
  return literal?.$type === "BooleanLiteralExpr" && literal.value === String(expected);
}

function indent(source: string): string {
  if (!source) {
    return "  ";
  }
  return source
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
}
