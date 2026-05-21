import type {
  LoweredEntityModel,
  LoweredEventModel,
  LoweredExpression,
  LoweredStatement,
} from "@/lowered-model";

import type { GeneratorNames } from "./shared";
import { emitOverlapTarget } from "./expressions";

export function collectOverlapBooleanFlagPairs(
  entity: LoweredEntityModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
): Array<{
  enterIndex: number;
  exitIndex: number;
  flagMember: string;
  targetBinding: string;
  gate?: { entityName: string; stateKey: string };
}> {
  const pairs: Array<{
    enterIndex: number;
    exitIndex: number;
    flagMember: string;
    targetBinding: string;
    gate?: { entityName: string; stateKey: string };
  }> = [];

  for (const [enterIndex, event] of entity.events.entries()) {
    if (event.kind !== "enter") {
      continue;
    }

    const enterMatch = matchOverlapEnterBooleanFlag(event, bindingMap, names);
    if (!enterMatch) {
      continue;
    }

    const targetName = getOverlapTargetEntityName(event.targetArgs[0]);
    if (!targetName) {
      continue;
    }

    const exitIndex = entity.events.findIndex(
      (candidate, index) =>
        index !== enterIndex &&
        candidate.kind === "exit" &&
        matchOverlapExitBooleanFlag(candidate, targetName, enterMatch.flagMember),
    );

    if (exitIndex < 0) {
      continue;
    }

    pairs.push({
      enterIndex,
      exitIndex,
      flagMember: enterMatch.flagMember,
      targetBinding: enterMatch.targetBinding,
      gate: enterMatch.gate,
    });
  }

  return pairs;
}

export function collectWhileOverlappingStatements(
  entity: LoweredEntityModel,
): Extract<LoweredStatement, { kind: "while-overlapping" }>[] {
  const matches: Extract<LoweredStatement, { kind: "while-overlapping" }>[] = [];

  const visit = (statements: LoweredStatement[]) => {
    for (const statement of statements) {
      switch (statement.kind) {
        case "while-overlapping":
          matches.push(statement);
          break;
        case "if":
          visit(statement.thenBody);
          visit(statement.elseBody ?? []);
          break;
        case "for":
        case "for-of":
          visit(statement.body);
          break;
      }
    }
  };

  for (const system of entity.systems) {
    visit(system.body);
  }

  for (const event of entity.events) {
    visit(event.body);
  }

  return matches;
}

function matchOverlapEnterBooleanFlag(
  event: LoweredEventModel,
  bindingMap: Map<string, string>,
  names: GeneratorNames,
):
  | {
      flagMember: string;
      targetBinding: string;
      gate?: { entityName: string; stateKey: string };
    }
  | undefined {
  const targetBinding = emitOverlapTarget(event.targetArgs[0], bindingMap, names);
  const targetName = getOverlapTargetEntityName(event.targetArgs[0]);
  if (!targetBinding) {
    return undefined;
  }

  if (event.body.length !== 1) {
    return undefined;
  }

  const [statement] = event.body;
  if (statement.kind === "state-assignment") {
    if (
      statement.entityName &&
      statement.stateKey &&
      statement.operator === "=" &&
      statement.value.kind === "boolean-literal" &&
      statement.value.value
    ) {
      return {
        flagMember: statement.stateKey,
        targetBinding,
      };
    }
    return undefined;
  }

  const guarded = matchNegatedFalseFreeGate(statement);
  if (!guarded || !targetName) {
    return undefined;
  }
  if (
    guarded.condition.entityName !== targetName ||
    guarded.assignment.entityName === undefined ||
    !guarded.assignment.stateKey
  ) {
    return undefined;
  }

  return {
    flagMember: guarded.assignment.stateKey,
    targetBinding,
    gate: {
      entityName: guarded.condition.entityName,
      stateKey: guarded.condition.stateKey,
    },
  };
}

function matchOverlapExitBooleanFlag(
  event: LoweredEventModel,
  targetName: string,
  flagMember: string,
): boolean {
  const eventTarget = getOverlapTargetEntityName(event.targetArgs[0]);
  if (eventTarget !== targetName) {
    return false;
  }

  if (event.body.length !== 1) {
    return false;
  }

  const [statement] = event.body;
  return isSelfBooleanAssignment(statement, flagMember, false);
}

function getOverlapTargetEntityName(expression: LoweredExpression | undefined): string | undefined {
  if (!expression) {
    return undefined;
  }

  switch (expression.kind) {
    case "identifier":
      return expression.name;
    case "resource":
      return expression.resource === "prefab" ? undefined : expression.name;
    case "raw":
      return expression.text;
    default:
      return undefined;
  }
}

function matchNegatedFalseFreeGate(statement: LoweredStatement):
  | {
      condition: Extract<LoweredExpression, { kind: "state-access" }>;
      assignment: Extract<LoweredStatement, { kind: "state-assignment" }>;
    }
  | undefined {
  if (
    statement.kind !== "if" ||
    statement.elseBody?.length ||
    statement.condition.kind !== "state-access" ||
    !statement.condition.stateKey ||
    statement.thenBody.length !== 1
  ) {
    return undefined;
  }

  const assignment = statement.thenBody[0];
  if (
    assignment.kind !== "state-assignment" ||
    !assignment.stateKey ||
    assignment.operator !== "=" ||
    assignment.value.kind !== "boolean-literal" ||
    !assignment.value.value
  ) {
    return undefined;
  }

  return {
    condition: statement.condition,
    assignment,
  };
}

export function getTouchBlockMember(entity: LoweredEntityModel): string | undefined {
  for (const event of entity.events) {
    if (event.kind !== "touchStart") {
      continue;
    }

    for (const statement of event.body) {
      const matched = matchNegatedSelfBooleanGuard(statement, entity.name);
      if (matched) {
        return matched;
      }
    }
  }

  return undefined;
}

export function getTouchStartHandlerBody(statements: LoweredStatement[]): LoweredStatement[] {
  if (statements.length !== 1) {
    return statements;
  }

  const [statement] = statements;
  const matched = matchNegatedSelfBooleanGuardStatement(statement);
  return matched ? matched.thenBody : statements;
}

export function getDragBooleanStateMember(entity: LoweredEntityModel): string | undefined {
  const startMember = entity.events
    .filter((event) => event.kind === "dragStart")
    .map((event) => findSelfBooleanAssignmentMember(event.body, entity.name, true))
    .find(Boolean);
  const endMember = entity.events
    .filter((event) => event.kind === "dragEnd")
    .map((event) => findSelfBooleanAssignmentMember(event.body, entity.name, false))
    .find(Boolean);

  return startMember && endMember && startMember === endMember ? startMember : undefined;
}

export function stripDragBooleanAssignments(
  statements: LoweredStatement[],
  eventKind: LoweredEventModel["kind"],
  member: string | undefined,
): LoweredStatement[] {
  if (!member) {
    return statements;
  }

  if (eventKind === "dragStart") {
    return statements.filter((statement) => !isSelfBooleanAssignment(statement, member, true));
  }

  if (eventKind === "dragEnd") {
    return statements.filter((statement) => !isSelfBooleanAssignment(statement, member, false));
  }

  return statements;
}

function findSelfBooleanAssignmentMember(
  statements: LoweredStatement[],
  entityName: string,
  expected: boolean,
): string | undefined {
  for (const statement of statements) {
    if (
      statement.kind === "state-assignment" &&
      statement.entityName === entityName &&
      statement.stateKey &&
      statement.operator === "=" &&
      statement.value.kind === "boolean-literal" &&
      statement.value.value === expected
    ) {
      return statement.stateKey;
    }
  }

  return undefined;
}

function isSelfBooleanAssignment(
  statement: LoweredStatement,
  member: string,
  expected: boolean,
): boolean {
  return (
    statement.kind === "state-assignment" &&
    statement.stateKey === member &&
    statement.operator === "=" &&
    statement.value.kind === "boolean-literal" &&
    statement.value.value === expected
  );
}

function matchNegatedSelfBooleanGuard(
  statement: LoweredStatement,
  entityName: string,
): string | undefined {
  const matched = matchNegatedSelfBooleanGuardStatement(statement);
  if (!matched) {
    return undefined;
  }

  return matched.condition.entityName === entityName ? matched.condition.stateKey : undefined;
}

function matchNegatedSelfBooleanGuardStatement(statement: LoweredStatement):
  | {
      condition: Extract<LoweredExpression, { kind: "state-access" }>;
      thenBody: LoweredStatement[];
    }
  | undefined {
  if (
    statement.kind !== "if" ||
    statement.elseBody?.length ||
    statement.condition.kind !== "unary" ||
    statement.condition.operator !== "!" ||
    statement.condition.operand.kind !== "state-access" ||
    !statement.condition.operand.stateKey
  ) {
    return undefined;
  }

  return {
    condition: statement.condition.operand,
    thenBody: statement.thenBody,
  };
}

export function isPointerFollowDragMoveBody(statements: LoweredStatement[]): boolean {
  if (statements.length !== 1) {
    return false;
  }

  const [statement] = statements;
  return (
    statement.kind === "helper-call" &&
    statement.helper === "moveTo" &&
    statement.args.length === 1 &&
    statement.args[0]?.kind === "pointer"
  );
}
