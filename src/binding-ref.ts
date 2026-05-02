import type { BindingPathSegmentInput, ComponentInput } from "./schema";

type SupportedComponent = ComponentInput;
type ComponentType = SupportedComponent["type"];

type BindingNode = {
  methods?: Record<string, BindingNode>;
  properties?: Record<string, BindingNode>;
};

const componentBindingTrees: Record<ComponentType, BindingNode> = {
  pos: {
    methods: {
      move: {},
    },
    properties: {
      pos: {
        properties: {
          x: {},
          y: {},
        },
      },
    },
  },
  sprite: {
    properties: {
      sprite: {},
    },
  },
  anchor: {},
  rotate: {
    properties: {
      angle: {},
    },
  },
};

const mergeNodeMap = (
  target: Record<string, BindingNode>,
  source: Record<string, BindingNode>,
) => {
  for (const [key, nextNode] of Object.entries(source)) {
    const currentNode = target[key];

    if (!currentNode) {
      target[key] = nextNode;
      continue;
    }

    mergeBindingNode(currentNode, nextNode);
  }
};

const mergeBindingNode = (target: BindingNode, source: BindingNode) => {
  if (source.properties) {
    target.properties ??= {};
    mergeNodeMap(target.properties, source.properties);
  }

  if (source.methods) {
    target.methods ??= {};
    mergeNodeMap(target.methods, source.methods);
  }
};

const getComponentBindingTree = (
  component: SupportedComponent,
): BindingNode => {
  return componentBindingTrees[component.type];
};

const getNormalizedSegmentName = (segment: BindingPathSegmentInput) => {
  return typeof segment === "string" ? segment : segment.name;
};

const isCallSegment = (segment: BindingPathSegmentInput) => {
  return typeof segment === "object" && segment.type === "call";
};

export const getEntityBindingTree = (
  components: readonly SupportedComponent[] | undefined,
) => {
  const tree: BindingNode = {
    methods: {
      destroy: {},
    },
    properties: {},
  };

  for (const component of components ?? []) {
    mergeBindingNode(tree, getComponentBindingTree(component));
  }

  return tree;
};

export const getEventBindingTree = (): BindingNode => {
  return {
    methods: {
      cancel: {},
    },
  };
};

export const isValidBindingPath = (
  root: BindingNode,
  path: BindingPathSegmentInput[],
): boolean => {
  let current: BindingNode = root;

  for (const segment of path) {
    const next: BindingNode | undefined = isCallSegment(segment)
      ? current.methods?.[getNormalizedSegmentName(segment)]
      : current.properties?.[getNormalizedSegmentName(segment)];

    if (!next) {
      return false;
    }

    current = next;
  }

  return true;
};

export const buildBindingAccessExpression = (
  binding: string,
  path: BindingPathSegmentInput[],
) => {
  return path.reduce((expression, segment) => {
    const member = getNormalizedSegmentName(segment);

    if (isCallSegment(segment)) {
      return `${expression}.${member}()`;
    }

    return `${expression}.${member}`;
  }, binding);
};

export const getEntityBindingKey = (id: string) => `entity:${id}`;
export const getEventBindingKey = (id: string) => `event:${id}`;
