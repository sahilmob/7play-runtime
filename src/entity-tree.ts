import type { EntityInput } from "./schema";

export const visitEntityTree = (
  root: EntityInput,
  visit: (entity: EntityInput, path: Array<string | number>) => void,
  path: Array<string | number> = ["root"],
) => {
  visit(root, path);

  for (const [index, child] of (root.children as EntityInput[] | undefined ?? []).entries()) {
    visitEntityTree(child, visit, [...path, "children", index]);
  }
};

export const collectEntitiesById = (root: EntityInput) => {
  const entitiesById = new Map<string, EntityInput>();

  visitEntityTree(root, (entity) => {
    entitiesById.set(entity.id, entity);
  });

  return entitiesById;
};
