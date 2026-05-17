import type {
  AssignmentValue,
  BooleanExpr,
  CallArg,
  ScalarExpr,
  Statement,
  StringExpr,
  Vec2Expr,
} from "@/generated/ast";
import type { Lowered2DSoundOptions, Lowered2DStatement } from "@/two-d/lowering/types";

export function lower2DStatements(systems: readonly Statement[] | undefined): Lowered2DStatement[] {
  const lowered: Lowered2DStatement[] = [];
  for (const system of systems ?? []) {
    lowered.push(lower2DStatement(system));
  }
  return lowered;
}

export function lower2DStatementsByPhase(
  systems: readonly Statement[] | undefined,
  phase: "declaration" | "execution",
): Lowered2DStatement[] {
  const lowered: Lowered2DStatement[] = [];
  for (const system of systems ?? []) {
    if (get2DSystemPhase(system) === phase) {
      lowered.push(lower2DStatement(system));
    }
  }
  return lowered;
}

function get2DSystemPhase(system: Statement): "declaration" | "execution" {
  return system.$type === "SoundControllerSystem" ? "declaration" : "execution";
}

function lower2DStatement(statement: Statement): Lowered2DStatement {
  switch (statement.$type) {
    case "ArrowKeysMovementSystem": {
      const arrowKeys = statement as Statement & { speed: ScalarExpr };
      return {
        kind: "onUpdate",
        body: [
          { kind: "declareLocalVec2", local: "direction", x: 0, y: 0 },
          { kind: "setVec2AxisOnKeyDown", axis: "x", key: "left", local: "direction", value: -1 },
          { kind: "setVec2AxisOnKeyDown", axis: "x", key: "right", local: "direction", value: 1 },
          { kind: "setVec2AxisOnKeyDown", axis: "y", key: "up", local: "direction", value: -1 },
          { kind: "setVec2AxisOnKeyDown", axis: "y", key: "down", local: "direction", value: 1 },
          { kind: "moveByNormalizedVec2IfNonZero", local: "direction", scale: arrowKeys.speed },
        ],
      };
    }
    case "ConstantVelocitySystem": {
      const constantVelocity = statement as Statement & { velocity: Vec2Expr };
      return { kind: "onUpdate", body: [{ kind: "moveBy", by: constantVelocity.velocity }] };
    }
    case "IfSystem": {
      const ifSystem = statement as Statement & {
        condition: BooleanExpr;
        thenBranch: Statement[];
        elseBranch: Statement[];
      };
      return {
        kind: "if",
        condition: ifSystem.condition,
        thenBranch: lower2DStatements(ifSystem.thenBranch),
        elseBranch: lower2DStatements(ifSystem.elseBranch),
      };
    }
    case "RepeatSystem": {
      const repeatSystem = statement as Statement & {
        body: Statement[];
        count: ScalarExpr;
        local?: string;
      };
      return {
        kind: "repeat",
        body: lower2DStatements(repeatSystem.body),
        count: repeatSystem.count,
        local: repeatSystem.local || "index",
      };
    }
    case "MoveBySystem":
      return { kind: "moveBy", by: (statement as Statement & { by: Vec2Expr }).by };
    case "MoveToSystem":
      return {
        kind: "moveTo",
        position: (statement as Statement & { position: Vec2Expr }).position,
      };
    case "CallSystem": {
      const callSystem = statement as Statement & {
        args?: CallArg[];
        target:
          | {
              $type: "EntityCallTarget";
              entity: { $refText: string };
              method: { $refText: string };
            }
          | { $type: "EventCallTarget"; event: { $refText: string }; method: { $refText: string } }
          | {
              $type: "SoundControllerCallTarget";
              controller: { $refText: string };
              method: { $refText: string };
            };
      };
      switch (callSystem.target.$type) {
        case "EntityCallTarget":
          return {
            kind: "callEntity",
            args: [...(callSystem.args ?? [])],
            entity: callSystem.target.entity.$refText,
            method: callSystem.target.method.$refText,
          };
        case "EventCallTarget":
          return {
            kind: "callEvent",
            event: callSystem.target.event.$refText,
            method: callSystem.target.method.$refText,
          };
        case "SoundControllerCallTarget":
          return {
            kind: "callController",
            args: [...(callSystem.args ?? [])],
            controller: callSystem.target.controller.$refText,
            method: callSystem.target.method.$refText,
          };
      }
    }
    case "DebugLogSystem":
      return {
        kind: "debugLog",
        args: [...((statement as Statement & { args: (StringExpr | string)[] }).args ?? [])],
      };
    case "DrawRectSystem": {
      const drawRect = statement as Statement & {
        color?: string;
        height: ScalarExpr;
        pos: Vec2Expr;
        width: ScalarExpr;
      };
      return {
        kind: "drawRect",
        color: drawRect.color,
        height: drawRect.height,
        pos: drawRect.pos,
        width: drawRect.width,
      };
    }
    case "DrawTextSystem": {
      const drawText = statement as Statement & {
        content: StringExpr | string;
        pos: Vec2Expr;
        size?: ScalarExpr;
      };
      return {
        kind: "drawText",
        content: drawText.content,
        pos: drawText.pos,
        size: drawText.size,
      };
    }
    case "KaboomSystem":
      return {
        kind: "kaboom",
        position: (statement as Statement & { position: Vec2Expr }).position,
      };
    case "LetSystem":
      return {
        kind: "declareLocal",
        local: (statement as Statement & { name: string }).name,
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "PauseSoundSystem":
      return {
        kind: "setSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
        paused: true,
      };
    case "PlaySoundOnceSystem": {
      const playSound = statement as Statement & {
        options?: readonly { $type: string }[];
        sound: { $refText: string };
      };
      return {
        kind: "playSoundOnce",
        options: lower2DSoundOptions(playSound.options),
        sound: playSound.sound.$refText,
      };
    }
    case "RotateSystem":
      return { kind: "rotateBy", by: (statement as Statement & { by: ScalarExpr }).by };
    case "ResumeSoundSystem":
      return {
        kind: "setSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
        paused: false,
      };
    case "SetVolumeSystem":
      return {
        kind: "setMasterVolume",
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "SetSystem": {
      const setSystem = statement as Statement & {
        target:
          | { $type: "LocalAssignmentTarget"; local: { $refText: string } }
          | {
              $type: "GenericRefExpr";
              access: unknown[];
              target: { $refText?: string; ref?: unknown };
            };
        value: AssignmentValue;
      };
      if (setSystem.target.$type === "LocalAssignmentTarget") {
        return {
          kind: "assignLocal",
          local: setSystem.target.local.$refText,
          value: setSystem.value,
        };
      }
      if (setSystem.target.access.length === 1 && setSystem.target.target.$refText !== "state") {
        const member = getPropertyAccessMemberName(setSystem.target.access[0]);
        if (member) {
          return {
            kind: "assignSoundControllerMember",
            controller: setSystem.target.target.$refText ?? "",
            member,
            value: setSystem.value,
          };
        }
      }
      if (setSystem.target.target.$refText === "state") {
        const member = getPropertyAccessMemberName(setSystem.target.access[0]);
        if (member) {
          return { kind: "assignStateMember", member, value: setSystem.value };
        }
      }
      if (setSystem.target.access.length === 2) {
        const first = getPropertyAccessMemberName(setSystem.target.access[0]);
        const member = getPropertyAccessMemberName(setSystem.target.access[1]);
        if (first === "state" && member) {
          return {
            kind: "assignStateMember",
            entity: setSystem.target.target.$refText ?? "",
            member,
            value: setSystem.value,
          };
        }
      }
      return {
        kind: "debugLog",
        args: [`Unsupported set target: ${(statement as { $type?: string }).$type ?? "unknown"}`],
      };
    }
    case "SoundControllerSystem": {
      const soundController = statement as Statement & {
        name: string;
        options?: readonly { $type: string }[];
        sound: { $refText: string };
      };
      return {
        kind: "createSoundController",
        name: soundController.name,
        options: lower2DSoundOptions(soundController.options),
        sound: soundController.sound.$refText,
      };
    }
    case "SpinSystem": {
      const spin = statement as Statement & { speed: ScalarExpr };
      return { kind: "onUpdate", body: [{ kind: "rotateByDelta", speed: spin.speed }] };
    }
    case "ToggleSoundSystem":
      return {
        kind: "toggleSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
      };
    default:
      return {
        kind: "debugLog",
        args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
      };
  }
}

function lower2DSoundOptions(
  options: readonly ({ $type: string } & Record<string, unknown>)[] | undefined,
): Lowered2DSoundOptions {
  const lowered: Lowered2DSoundOptions = { loop: false, paused: false };
  for (const option of options ?? []) {
    switch (option.$type) {
      case "LoopSoundOption":
        lowered.loop = true;
        break;
      case "PausedSoundOption":
        lowered.paused = true;
        break;
      case "DetuneSoundOption":
        lowered.detune = option.detune as ScalarExpr;
        break;
      case "VolumeSoundOption":
        lowered.volume = option.volume as ScalarExpr;
        break;
      case "SpeedSoundOption":
        lowered.speed = option.speed as ScalarExpr;
        break;
    }
  }
  return lowered;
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
