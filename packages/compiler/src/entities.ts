import { getEntityBindingKey } from "@7play/types/schema/binding-ref";
import { buildComponents } from "@/components";
import { buildEvents } from "@/events";
import { buildSystems } from "@/systems";
import { Bindings, RootEntity, Systems } from "@/types";
import { visitEntityTree } from "@7play/core/entity-tree";
import { toIdentifier } from "@/lib/helper";

export const buildRootEntity = (root: RootEntity, bindings: Bindings, parentBinding: string) => {
  return buildEntity(root, bindings, parentBinding);
};

export const buildEntity = (
  entity: RootEntity,
  bindings: Bindings,
  parentBinding: string,
): string => {
  const binding = bindings.get(getEntityBindingKey(entity.id));

  if (!binding) {
    throw new Error(`Unknown entity binding: ${entity.id}`);
  }

  const childrenSrc = (entity.children ?? [])
    .map((child) => buildEntity(child as RootEntity, bindings, binding))
    .join("\n");
  const systemsSrc = buildSystems(entity.systems as Systems, bindings, binding);
  const eventsSrc = buildEvents(entity.events, bindings, binding);

  return [
    `const ${binding} = ${parentBinding}.add([${buildComponents(entity.components, bindings)}]);`,
    childrenSrc,
    systemsSrc,
    eventsSrc,
  ]
    .filter(Boolean)
    .join("\n");
};

export const registerEntityBindings = (root: RootEntity, bindings: Bindings) => {
  visitEntityTree(root, (entity) => {
    bindings.set(
      getEntityBindingKey(entity.id),
      `${toIdentifier(entity.name)}_${toIdentifier(entity.id)}`,
    );
  });
};
