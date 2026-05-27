import { RuntimeFlags } from "./components/core";
import { addRuntimePipeCleanup } from "./pipe";
import type { ThreeRuntimeWorld } from "./types";

export const DEFAULT_RUNTIME_CLAIM_CHANNEL = "default";

export type RuntimeEntityClaimRegistry = {
  channelOwners: Map<string, Map<number, number>>;
  pipeClaims: Map<number, Set<string>>;
};

export function createRuntimeEntityClaimRegistry(): RuntimeEntityClaimRegistry {
  return {
    channelOwners: new Map(),
    pipeClaims: new Map(),
  };
}

export function claimRuntimeEntity(
  world: ThreeRuntimeWorld,
  pipeId: number,
  entity: number,
  channel = DEFAULT_RUNTIME_CLAIM_CHANNEL,
): boolean {
  if (entity == null) {
    return false;
  }
  if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
    return false;
  }

  const currentOwner = getClaimOwners(world, channel).get(entity);
  if (currentOwner !== undefined && currentOwner !== pipeId) {
    return false;
  }
  if (currentOwner === pipeId) {
    return true;
  }

  getClaimOwners(world, channel).set(entity, pipeId);
  let pipeClaims = world.claims.pipeClaims.get(pipeId);
  if (!pipeClaims) {
    pipeClaims = new Set<string>();
    world.claims.pipeClaims.set(pipeId, pipeClaims);
  }
  pipeClaims.add(createClaimKey(channel, entity));

  addRuntimePipeCleanup(world, pipeId, () => {
    releaseRuntimePipeEntityClaim(world, pipeId, entity, channel);
  });

  return true;
}

export function releaseRuntimePipeEntityClaim(
  world: ThreeRuntimeWorld,
  pipeId: number,
  entity: number,
  channel = DEFAULT_RUNTIME_CLAIM_CHANNEL,
): void {
  const owners = world.claims.channelOwners.get(channel);
  if (owners?.get(entity) === pipeId) {
    owners.delete(entity);
    if (owners.size === 0) {
      world.claims.channelOwners.delete(channel);
    }
  }

  const pipeClaims = world.claims.pipeClaims.get(pipeId);
  if (!pipeClaims) {
    return;
  }

  pipeClaims.delete(createClaimKey(channel, entity));
  if (pipeClaims.size === 0) {
    world.claims.pipeClaims.delete(pipeId);
  }
}

export function isRuntimeEntityClaimed(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  channel = DEFAULT_RUNTIME_CLAIM_CHANNEL,
): boolean {
  if (entity == null) {
    return false;
  }
  return getClaimOwners(world, channel).has(entity);
}

function getClaimOwners(world: ThreeRuntimeWorld, channel: string): Map<number, number> {
  let owners = world.claims.channelOwners.get(channel);
  if (!owners) {
    owners = new Map<number, number>();
    world.claims.channelOwners.set(channel, owners);
  }
  return owners;
}

function createClaimKey(channel: string, entity: number): string {
  return `${channel}:${entity}`;
}
