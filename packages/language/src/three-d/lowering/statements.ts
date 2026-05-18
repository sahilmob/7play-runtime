import type {
  AssignmentValue,
  BooleanExpr,
  CallArg,
  Component,
  Entity,
  LocalScalarRefExpr,
  NumberLiteralExpr,
  Spawn3D,
  ScalarExpr,
  Statement,
  StringExpr,
  Vec3Expr,
  Vec3LiteralExpr,
} from "@/generated/ast";
import { isSpawnAt3D, isSpawnGrid3D, isSpawnRing3D } from "@/generated/ast";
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

export function lower3DSpawnStatements(entity: Entity): Lowered3DStatement[] {
  const lowered: Lowered3DStatement[] = [];
  for (const [spawnGroup, spawn] of (
    (entity as Entity & { spawns?: Spawn3D[] }).spawns ?? []
  ).entries()) {
    lowered.push(...lower3DSpawnStatement(spawn, spawnGroup));
  }
  return lowered;
}

function get3DSystemPhase(system: Statement): "declaration" | "execution" {
  return system.$type === "SoundControllerSystem" ? "declaration" : "execution";
}

function lower3DStatement(statement: Statement, entity?: Entity): Lowered3DStatement {
  switch (statement.$type) {
    case "DebugLog3DSystem":
      return {
        kind: "debugLog",
        args: [...((statement as Statement & { args: (StringExpr | string)[] }).args ?? [])],
      };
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
    case "RepeatSystem": {
      const repeatSystem = statement as Statement & {
        body: Statement[];
        count: ScalarExpr;
        local?: string;
      };
      return {
        kind: "repeat",
        body: lower3DStatements(repeatSystem.body, entity),
        count: repeatSystem.count,
        local: repeatSystem.local || "index",
      };
    }
    case "RepeatEachSystem": {
      const repeatEachSystem = statement as Statement & {
        body: Statement[];
        index?: string;
        item: string;
        source?: { $refText?: string; ref?: { items?: Vec3Expr[] } };
      };
      return {
        kind: "repeatEachVec3",
        body: lower3DStatements(repeatEachSystem.body, entity),
        indexLocal: repeatEachSystem.index,
        itemLocal: repeatEachSystem.item,
        sourceName: repeatEachSystem.source?.$refText ?? "",
        items: ((repeatEachSystem.source?.ref?.items ?? []) as Vec3Expr[]).filter(
          (item): item is Vec3LiteralExpr => item.$type === "Vec3LiteralExpr",
        ),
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
    case "RenderTemplate3DSystem": {
      const renderSystem = statement as Statement & {
        entity?: { $refText: string };
        prefab?: { $refText: string };
        overrides?: Component[];
      };
      const targetKind = renderSystem.prefab ? "prefab" : "entity";
      const targetName = renderSystem.prefab?.$refText ?? renderSystem.entity?.$refText;
      if (!targetName) {
        return unsupported3DStatement(statement);
      }
      return {
        kind: "renderTemplateInstance",
        overrides: [...(renderSystem.overrides ?? [])],
        targetKind,
        targetName,
      };
    }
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
    case "WhileOverlappingSystem": {
      const whileOverlapping = statement as Statement & {
        body: Statement[];
        target: { $refText: string };
      };
      return {
        kind: "whileOverlapping",
        body: lower3DStatements(whileOverlapping.body, entity),
        target: whileOverlapping.target.$refText,
      };
    }
    default:
      return unsupported3DStatement(statement);
  }
}

function lower3DSpawnStatement(spawn: Spawn3D, spawnGroup: number): Lowered3DStatement[] {
  if (isSpawnAt3D(spawn)) {
    const prefabName = spawn.prefab.$refText;
    if (!prefabName) {
      return [];
    }
    return [
      {
        kind: "spawnTemplateInstance",
        key: `__spawn:${spawnGroup}`,
        keyParts: [`__spawn:${spawnGroup}`],
        layout: { mode: "at", position: spawn.position },
        targetKind: "prefab",
        targetName: prefabName,
      },
    ];
  }
  if (isSpawnRing3D(spawn)) {
    const prefabName = spawn.prefab.$refText;
    if (!prefabName) {
      return [];
    }
    const local = `spawnIndex_${spawnGroup}`;
    const count = Math.max(1, Math.floor(spawn.count));
    return [
      {
        kind: "repeat",
        count: numberLiteral(count),
        local,
        body: [
          {
            kind: "spawnTemplateInstance",
            key: `__spawn:${spawnGroup}`,
            keyParts: [`__spawn:${spawnGroup}`, { local }],
            layout: {
              mode: "ring",
              angle: addScalar(
                numberLiteral(spawn.startAngle ?? 0),
                mulScalar(divScalar(localScalar(local), numberLiteral(count)), numberLiteral(360)),
              ),
              center: spawn.center,
              radius: spawn.radius,
            },
            targetKind: "prefab",
            targetName: prefabName,
          },
        ],
      },
    ];
  }
  if (isSpawnGrid3D(spawn)) {
    const prefabName = spawn.prefab.$refText;
    if (!prefabName) {
      return [];
    }
    const rowLocal = `spawnRow_${spawnGroup}`;
    const colLocal = `spawnCol_${spawnGroup}`;
    return [
      {
        kind: "repeat",
        count: numberLiteral(Math.max(1, Math.floor(spawn.rows))),
        local: rowLocal,
        body: [
          {
            kind: "repeat",
            count: numberLiteral(Math.max(1, Math.floor(spawn.cols))),
            local: colLocal,
            body: [
              {
                kind: "spawnTemplateInstance",
                key: `__spawn:${spawnGroup}`,
                keyParts: [`__spawn:${spawnGroup}`, { local: rowLocal }, { local: colLocal }],
                layout: {
                  mode: "grid",
                  col: localScalar(colLocal),
                  origin: spawn.origin,
                  row: localScalar(rowLocal),
                  step: spawn.step,
                },
                targetKind: "prefab",
                targetName: prefabName,
              },
            ],
          },
        ],
      },
    ];
  }
  return [];
}

function numberLiteral(value: number): NumberLiteralExpr {
  return { $type: "NumberLiteralExpr", value } as NumberLiteralExpr;
}

function localScalar(local: string): LocalScalarRefExpr {
  return { $type: "LocalScalarRefExpr", local } as LocalScalarRefExpr;
}

function addScalar(left: ScalarExpr, right: ScalarExpr): ScalarExpr {
  return { $type: "AddScalarExpr", left, right } as ScalarExpr;
}

function mulScalar(left: ScalarExpr, right: ScalarExpr): ScalarExpr {
  return { $type: "MulScalarExpr", left, right } as ScalarExpr;
}

function divScalar(left: ScalarExpr, right: ScalarExpr): ScalarExpr {
  return { $type: "DivScalarExpr", left, right } as ScalarExpr;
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

function unsupported3DStatement(statement: Statement): Lowered3DStatement {
  return {
    kind: "debugLog",
    args: [`Unsupported system: ${(statement as { $type?: string }).$type ?? "unknown"}`],
  };
}
