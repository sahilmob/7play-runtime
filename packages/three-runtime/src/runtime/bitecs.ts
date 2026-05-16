import {
  addComponent,
  addEntity,
  getRelationTargets,
  hasComponent,
  observe,
  onAdd,
  onRemove,
  query,
  removeEntity,
} from "bitecs";
import type { ComponentRef, EntityId, Relation, World } from "bitecs";

export function addRuntimeComponent(world: World, component: ComponentRef, entity: EntityId): void {
  addComponent(world, entity, component);
}

export function addRuntimeEntity(world: World): EntityId {
  return addEntity(world);
}

export function removeRuntimeEntity(world: World, entity: EntityId): void {
  removeEntity(world, entity);
}

export function hasRuntimeComponent(
  world: World,
  entity: EntityId,
  component: ComponentRef,
): boolean {
  return hasComponent(world, entity, component);
}

export function queryRuntime(components: ComponentRef[]) {
  return (world: World): readonly EntityId[] => query(world, components) as readonly EntityId[];
}

export function getRuntimeQueryEntities(
  world: World,
  components: ComponentRef[],
): readonly EntityId[] {
  return query(world, components) as readonly EntityId[];
}

export function getRuntimeRelationTargets(
  world: World,
  entity: EntityId,
  relation: Relation<any>,
): Iterable<EntityId> {
  return getRelationTargets(world, entity, relation) as Iterable<EntityId>;
}

export function observeRuntimeOnAdd(
  world: World,
  component: ComponentRef,
  callback: (entity: EntityId) => void,
): () => void {
  return observe(world, onAdd(component), callback);
}

export function observeRuntimeOnRemove(
  world: World,
  component: ComponentRef,
  callback: (entity: EntityId) => void,
): () => void {
  return observe(world, onRemove(component), callback);
}
