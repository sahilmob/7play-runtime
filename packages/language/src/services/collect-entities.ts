import type { Entity } from "@/generated/ast";

export type NamedEntity = Entity & { name: string };

export function collectNamedEntities(root: Entity): NamedEntity[] {
  const entities: NamedEntity[] = [];

  for (const child of root.children ?? []) {
    collectNamedEntitiesInto(child, entities);
  }

  return entities;
}

function collectNamedEntitiesInto(entity: Entity, entities: NamedEntity[]): void {
  if (entity.name) {
    entities.push(entity as NamedEntity);
  }

  for (const child of entity.children ?? []) {
    collectNamedEntitiesInto(child, entities);
  }
}
