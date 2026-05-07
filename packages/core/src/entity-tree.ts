import type { EntityInput } from "@7play/types";

export const visitEntityTree = (
  root: EntityInput,
  visitor: (entity: EntityInput, path: Array<string | number>) => void,
  path: Array<string | number> = ["root"],
) => {
  visitor(root, path);

  for (const [index, child] of (
    (root.children as EntityInput[] | undefined) ?? []
  ).entries()) {
    visitEntityTree(child, visitor, [...path, "children", index]);
  }
};

export const collectEntitiesById = (root: EntityInput) => {
  const entitiesById = new Map<string, EntityInput>();

  visitEntityTree(root, (entity) => {
    entitiesById.set(entity.id, entity);
  });

  return entitiesById;
};
