import type {
  AssignmentValue,
  BooleanExpr,
  BuildZoneComponent,
  CallArg,
  Entity,
  ScalarExpr,
  Statement,
  SourceZoneComponent,
  StringExpr,
  Vec3Expr,
} from "@/generated/ast";
import type { Lowered3DSoundOptions, Lowered3DStatement } from "@/three-d/lowering/types";

export function lower3DStatements(
  systems: readonly Statement[] | undefined,
  entity?: Entity,
): Lowered3DStatement[] {
  const lowered: Lowered3DStatement[] = [];
  for (const system of systems ?? []) {
    lowered.push(lower3DStatement(system, entity));
  }
  return lowered;
}

export function lower3DStatementsByPhase(
  systems: readonly Statement[] | undefined,
  phase: "declaration" | "execution",
  entity?: Entity,
): Lowered3DStatement[] {
  const lowered: Lowered3DStatement[] = [];
  for (const system of systems ?? []) {
    if (get3DSystemPhase(system) === phase) {
      lowered.push(lower3DStatement(system, entity));
    }
  }
  return lowered;
}

function get3DSystemPhase(system: Statement): "declaration" | "execution" {
  return system.$type === "SoundControllerSystem" ? "declaration" : "execution";
}

function lower3DStatement(statement: Statement, entity?: Entity): Lowered3DStatement {
  switch (statement.$type) {
    case "CollectIntoSystem": {
      if (!entity) {
        return unsupported3DStatement(statement);
      }
      const collectInto = statement as Statement & {
        worker: { $refText: string };
        carried: { $refText: string };
        capacity: { $refText: string };
      };
      const stockBinding = getSourceZoneStockBindingName(entity);
      if (!stockBinding) {
        return unsupported3DStatement(statement);
      }
      return {
        kind: "collectInto",
        capacityBinding: collectInto.capacity.$refText,
        carriedBinding: collectInto.carried.$refText,
        stockBinding,
        worker: collectInto.worker.$refText,
      };
    }
    case "CompleteBuildSystem": {
      if (!entity) {
        return unsupported3DStatement(statement);
      }
      const buildZone = getBuildZoneBindings(entity);
      if (
        !buildZone?.progressBindingName ||
        !buildZone.goalBindingName ||
        !buildZone.completeBindingName
      ) {
        return unsupported3DStatement(statement);
      }
      return {
        kind: "completeBuild",
        completeBinding: buildZone.completeBindingName,
        goalBinding: buildZone.goalBindingName,
        progressBinding: buildZone.progressBindingName,
      };
    }
    case "DebugLog3DSystem":
      return {
        kind: "debugLog",
        args: [...((statement as Statement & { args: (StringExpr | string)[] }).args ?? [])],
      };
    case "DepositIntoSystem": {
      if (!entity) {
        return unsupported3DStatement(statement);
      }
      const depositInto = statement as Statement & {
        worker: { $refText: string };
        carried: { $refText: string };
      };
      const buildZone = getBuildZoneBindings(entity);
      if (
        !buildZone?.progressBindingName ||
        !buildZone.goalBindingName ||
        !buildZone.completeBindingName
      ) {
        return unsupported3DStatement(statement);
      }
      return {
        kind: "depositInto",
        carriedBinding: depositInto.carried.$refText,
        goalBinding: buildZone.goalBindingName,
        progressBinding: buildZone.progressBindingName,
        worker: depositInto.worker.$refText,
      };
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
        thenBranch: lower3DStatements(ifSystem.thenBranch, entity),
        elseBranch: lower3DStatements(ifSystem.elseBranch, entity),
      };
    }
    case "LetSystem":
      return {
        kind: "declareLocal",
        local: (statement as Statement & { name: string }).name,
        value: (statement as Statement & { value: ScalarExpr }).value,
      };
    case "MoveBy3DSystem":
      return { kind: "moveBy", by: (statement as Statement & { by: Vec3Expr }).by };
    case "MoveTo3DSystem":
      return {
        kind: "moveTo",
        position: (statement as Statement & { position: Vec3Expr }).position,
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
        options: lower3DSoundOptions(playSound.options),
        sound: playSound.sound.$refText,
      };
    }
    case "RotateBy3DSystem":
      return { kind: "rotateBy", by: (statement as Statement & { by: Vec3Expr }).by };
    case "CallSystem": {
      const callSystem = statement as Statement & {
        args?: CallArg[];
        target: {
          $type: "EntityCallTarget";
          entity: { $refText: string };
          method: { $refText: string };
        };
      };
      if (callSystem.target.$type === "EntityCallTarget") {
        return {
          kind: "callEntity",
          args: [...(callSystem.args ?? [])],
          entity: callSystem.target.entity.$refText,
          method: callSystem.target.method.$refText,
        };
      }
      return unsupported3DStatement(statement);
    }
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
          | { $type: "LocalAssignmentTarget"; local: { local: string } }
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
          local: setSystem.target.local.local,
          value: setSystem.value,
        };
      }
      if (setSystem.target.$type === "GenericRefExpr") {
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
      }
      return unsupported3DStatement(statement);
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
        options: lower3DSoundOptions(soundController.options),
        sound: soundController.sound.$refText,
      };
    }
    case "ToggleSoundSystem":
      return {
        kind: "toggleSoundPaused",
        controller: (statement as Statement & { controller: { $refText: string } }).controller
          .$refText,
      };
    default:
      return unsupported3DStatement(statement);
  }
}

function lower3DSoundOptions(
  options: readonly ({ $type: string } & Record<string, unknown>)[] | undefined,
): Lowered3DSoundOptions {
  const lowered: Lowered3DSoundOptions = { loop: false, paused: false };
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

function getSourceZoneStockBindingName(entity: Entity): string | undefined {
  for (const component of entity.components) {
    if (component.$type === "SourceZoneComponent") {
      return (component as SourceZoneComponent).stock.$refText;
    }
  }
  return undefined;
}

function getBuildZoneBindings(entity: Entity):
  | {
      completeBindingName?: string;
      goalBindingName?: string;
      progressBindingName?: string;
    }
  | undefined {
  for (const component of entity.components) {
    if (component.$type === "BuildZoneComponent") {
      const buildZone = component as BuildZoneComponent;
      return {
        completeBindingName: buildZone.complete.$refText,
        goalBindingName: buildZone.goal.$refText,
        progressBindingName: buildZone.progress.$refText,
      };
    }
  }
  return undefined;
}

function unsupported3DStatement(statement: Statement): Lowered3DStatement {
  return {
    kind: "debugLog",
    args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
  };
}
