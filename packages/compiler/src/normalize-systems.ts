import T from "typebox";

import { Event as EventSchema, type EntityInput } from "@7play/types/schema";
import type { BindingRefInput } from "@7play/types/schema/types";
import { System as SystemSchema } from "@7play/types/schema/systems";

type Event = T.Static<typeof EventSchema>;
type System = T.Static<typeof SystemSchema>;

const getSoundControllerPausedTarget = (
  soundControllerId: string,
): BindingRefInput => ({
  type: "binding-ref",
  soundControllerId,
  path: ["paused"],
});

const getLocalTarget = (
  localId: string,
  path?: BindingRefInput["path"],
): BindingRefInput => ({
  type: "binding-ref",
  localId,
  path,
});

const createNormalizedEventId = (
  entityId: string,
  systemType: string,
  index: number,
) => `__normalized_${entityId}_${systemType}_${index}`;

const normalizeSoundControllerAlias = (system: System): System | null => {
  switch (system.type) {
    case "resume-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: false,
      } as System;
    case "pause-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: true,
      } as System;
    case "toggle-sound":
      return {
        type: "set",
        target: getSoundControllerPausedTarget(
          system.controller.soundControllerId,
        ),
        value: {
          type: "not",
          value: getSoundControllerPausedTarget(
            system.controller.soundControllerId,
          ),
        },
      } as System;
    default:
      return null;
  }
};

const normalizeGeneratedSystem = (system: System): System => {
  if (system.type === "if") {
    return {
      ...system,
      then: (system.then as System[]).map(normalizeGeneratedSystem),
      else: system.else
        ? (system.else as System[]).map(normalizeGeneratedSystem)
        : [],
    } as System;
  }

  return normalizeSoundControllerAlias(system) ?? system;
};

const expandHighLevelSystemToEvent = (
  system: System,
  entityId: string,
  index: number,
): Event | null => {
  switch (system.type) {
    case "spin":
      return {
        id: createNormalizedEventId(entityId, system.type, index),
        type: "onUpdate",
        callbacks: [
          {
            type: "rotate",
            entityId: system.entityId,
            by: {
              type: "mul",
              left: system.speed,
              right: {
                type: "dt",
              },
            },
          },
        ],
      } as Event;
    case "constant-velocity":
      return {
        id: createNormalizedEventId(entityId, system.type, index),
        type: "onUpdate",
        callbacks: [
          {
            type: "move",
            entityId: system.entityId,
            by: system.velocity,
          },
        ],
      } as Event;
    case "arrow-keys-movement":
      return {
        id: createNormalizedEventId(entityId, system.type, index),
        type: "onUpdate",
        callbacks: [
          {
            type: "let",
            id: "direction",
            value: {
              type: "vec2",
              x: 0,
              y: 0,
            },
          },
          {
            type: "if",
            condition: { type: "is-key-down", key: "left" },
            then: [
              {
                type: "set",
                target: getLocalTarget("direction", ["x"]),
                value: -1,
              },
            ],
          },
          {
            type: "if",
            condition: { type: "is-key-down", key: "right" },
            then: [
              {
                type: "set",
                target: getLocalTarget("direction", ["x"]),
                value: 1,
              },
            ],
          },
          {
            type: "if",
            condition: { type: "is-key-down", key: "up" },
            then: [
              {
                type: "set",
                target: getLocalTarget("direction", ["y"]),
                value: -1,
              },
            ],
          },
          {
            type: "if",
            condition: { type: "is-key-down", key: "down" },
            then: [
              {
                type: "set",
                target: getLocalTarget("direction", ["y"]),
                value: 1,
              },
            ],
          },
          {
            type: "if",
            condition: {
              type: "not",
              value: {
                type: "call",
                target: getLocalTarget("direction", [
                  { type: "call", name: "isZero" },
                ]),
                args: [],
              },
            },
            then: [
              {
                type: "move",
                entityId: system.entityId,
                by: {
                  type: "scale",
                  value: {
                    type: "call",
                    target: getLocalTarget("direction", [
                      { type: "call", name: "unit" },
                    ]),
                    args: [],
                  },
                  by: system.speed,
                },
              },
            ],
          },
        ],
      } as Event;
    default:
      return null;
  }
};

const normalizeEvent = (event: Event): Event => ({
  ...event,
  callbacks: normalizeSystems(event.callbacks as System[]),
});

export const normalizeSystem = (system: System): System =>
  normalizeGeneratedSystem(system);

export const normalizeSystems = (
  systems: readonly System[] | undefined,
): System[] => {
  return (systems ?? []).map(normalizeSystem);
};

const normalizeEntity = (entity: EntityInput): EntityInput => {
  const rawSystems = (entity.systems ?? []) as System[];
  const retainedSystems: System[] = [];
  const generatedEvents: Event[] = [];

  rawSystems.forEach((system, index) => {
    const generatedEvent = expandHighLevelSystemToEvent(
      system,
      entity.id,
      index,
    );

    if (generatedEvent) {
      generatedEvents.push(normalizeEvent(generatedEvent));
      return;
    }

    retainedSystems.push(normalizeSystem(system));
  });

  const normalizedEvents = (entity.events ?? []).map(normalizeEvent);
  const normalizedChildren = (entity.children ?? []).map((child) =>
    normalizeEntity(child as EntityInput),
  );

  return {
    ...entity,
    children: normalizedChildren,
    events: [...normalizedEvents, ...generatedEvents],
    systems: retainedSystems,
  };
};

export const normalizeRootEntity = (root: EntityInput): EntityInput => {
  return normalizeEntity(root);
};
