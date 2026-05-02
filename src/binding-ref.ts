import type { ComponentInput } from "./schema";

type BindingTree = true | { [key: string]: BindingTree };
type SupportedComponent = ComponentInput;
type ComponentType = SupportedComponent["type"];

const componentBindingTrees: Record<
  ComponentType,
  Record<string, BindingTree>
> = {
  pos: {
    pos: {
      x: true,
      y: true,
    },
  },
  sprite: {
    sprite: true,
  },
};

const mergeBindingTree = (
  target: Record<string, BindingTree>,
  source: Record<string, BindingTree>,
) => {
  for (const [key, nextValue] of Object.entries(source)) {
    const currentValue = target[key];

    if (!currentValue) {
      target[key] = nextValue;
      continue;
    }

    if (currentValue === true || nextValue === true) {
      target[key] = true;
      continue;
    }

    mergeBindingTree(currentValue, nextValue);
  }
};

const getComponentBindingTree = (
  component: SupportedComponent,
): Record<string, BindingTree> => {
  return componentBindingTrees[component.type];
};

export const getEntityBindingTree = (
  components: readonly SupportedComponent[] | undefined,
) => {
  const tree: Record<string, BindingTree> = {};

  for (const component of components ?? []) {
    mergeBindingTree(tree, getComponentBindingTree(component));
  }

  return tree;
};

export const isValidBindingPath = (
  components: readonly SupportedComponent[] | undefined,
  path: string[],
): boolean => {
  let current: BindingTree = getEntityBindingTree(components);

  for (const segment of path) {
    if (current === true) {
      return false;
    }

    const next: BindingTree | undefined = current[segment];

    if (!next) {
      return false;
    }

    current = next;
  }

  return true;
};

export const getEntityBindingKey = (id: string) => `entity:${id}`;
