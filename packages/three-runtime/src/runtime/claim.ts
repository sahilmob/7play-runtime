import { RuntimeFlags } from "./components/core";
import type { ThreeRuntimeWorld } from "./types";

export const DEFAULT_RUNTIME_CLAIM_CHANNEL = "default";

export type RuntimeEntityClaimRegistry = {
  channelOwners: Map<string, Set<number>>;
};

export function createRuntimeEntityClaimRegistry(): RuntimeEntityClaimRegistry {
  return {
    channelOwners: new Map(),
  };
}

export function claimRuntimeEntity(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
  channel = DEFAULT_RUNTIME_CLAIM_CHANNEL,
): boolean {
  if (entity == null) {
    return false;
  }
  if (RuntimeFlags.alive[entity] !== 1 || RuntimeFlags.active[entity] !== 1) {
    return false;
  }

  const owners = getClaimOwners(world, channel);
  if (owners.has(entity)) {
    return false;
  }
  owners.add(entity);
  return true;
}

export function releaseRuntimeEntityClaims(
  world: ThreeRuntimeWorld,
  entity: number | null | undefined,
): void {
  if (entity == null) {
    return;
  }
  for (const [channel, owners] of world.claims.channelOwners) {
    owners.delete(entity);
    if (owners.size === 0) {
      world.claims.channelOwners.delete(channel);
    }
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

function getClaimOwners(world: ThreeRuntimeWorld, channel: string): Set<number> {
  let owners = world.claims.channelOwners.get(channel);
  if (!owners) {
    owners = new Set<number>();
    world.claims.channelOwners.set(channel, owners);
  }
  return owners;
}
