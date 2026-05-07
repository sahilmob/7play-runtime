import { ComponentInput } from "./components";
import { BindingPathSegmentInput } from "./types";

type SupportedComponent = ComponentInput;
type ComponentType = SupportedComponent["type"];
export type BindingValueType =
  | "boolean"
  | "number"
  | "string"
  | "vec2"
  | "unknown";

type BindingNode = {
  methods?: Record<string, BindingNode>;
  properties?: Record<string, BindingNode>;
  valueType?: BindingValueType;
};

const componentBindingTrees: Record<ComponentType, BindingNode> = {
  pos: {
    methods: {
      move: {},
    },
    properties: {
      pos: {
        valueType: "vec2",
        properties: {
          x: {
            valueType: "number",
          },
          y: {
            valueType: "number",
          },
        },
      },
    },
  },
  "hex-color": {
    properties: {
      r: {
        valueType: "number",
      },
      g: {
        valueType: "number",
      },
      b: {
        valueType: "number",
      },
    },
  },
  "rgb-color": {
    properties: {
      r: {
        valueType: "number",
      },
      g: {
        valueType: "number",
      },
      b: {
        valueType: "number",
      },
    },
  },
  circle: {},
  rect: {},
  outline: {
    properties: {
      width: {
        valueType: "number",
      },
      color: {
        valueType: "string",
      },
      opacity: {
        valueType: "number",
      },
    },
  },
  text: {
    properties: {
      text: {
        valueType: "string",
      },
      textSize: {
        valueType: "number",
      },
    },
  },
  opacity: {
    properties: {
      opacity: {
        valueType: "number",
      },
    },
  },
  polygon: {},
  sprite: {
    properties: {
      sprite: {
        valueType: "unknown",
      },
    },
  },
  anchor: {},
  rotate: {
    properties: {
      angle: {
        valueType: "number",
      },
    },
  },
  dir: {
    properties: {
      dir: {
        valueType: "vec2",
        properties: {
          x: {
            valueType: "number",
          },
          y: {
            valueType: "number",
          },
        },
      },
    },
  },
  velocity: {
    properties: {
      velocity: {
        valueType: "vec2",
        properties: {
          x: {
            valueType: "number",
          },
          y: {
            valueType: "number",
          },
        },
      },
    },
  },
  speed: {
    properties: {
      speed: {
        valueType: "number",
      },
    },
  },
  scale: {
    properties: {
      scale: {
        valueType: "vec2",
        properties: {
          x: {
            valueType: "number",
          },
          y: {
            valueType: "number",
          },
        },
      },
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

const getNormalizedSegmentName = (segment: BindingPathSegmentInput): string => {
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

export const getSoundControllerBindingTree = (): BindingNode => {
  return {
    properties: {
      paused: {
        valueType: "boolean",
      },
      loop: {
        valueType: "boolean",
      },
      volume: {
        valueType: "number",
      },
      speed: {
        valueType: "number",
      },
      detune: {
        valueType: "number",
      },
    },
    methods: {
      stop: {},
      seek: {},
      time: {
        valueType: "number",
      },
      duration: {
        valueType: "number",
      },
    },
  };
};

export const isValidBindingPath = (
  root: BindingNode,
  path: BindingPathSegmentInput[],
): boolean => {
  return getBindingPathNode(root, path) !== undefined;
};

export const getBindingPathNode = (
  root: BindingNode,
  path: BindingPathSegmentInput[],
) => {
  let current: BindingNode = root;

  for (const segment of path) {
    const next: BindingNode | undefined = isCallSegment(segment)
      ? current.methods?.[getNormalizedSegmentName(segment)]
      : current.properties?.[getNormalizedSegmentName(segment)];

    if (!next) {
      return undefined;
    }

    current = next;
  }

  return current;
};

export const getBindingValueType = (
  root: BindingNode,
  path: BindingPathSegmentInput[],
) => {
  return getBindingPathNode(root, path)?.valueType;
};

export const buildBindingAccessExpression = (
  binding: string,
  path?: BindingPathSegmentInput[],
): string => {
  if (!path) return binding;

  return path.reduce<string>((expression, segment) => {
    const member = getNormalizedSegmentName(segment);

    if (isCallSegment(segment)) {
      return `${expression}.${member}()`;
    }

    return `${expression}.${member}`;
  }, binding);
};

export const getEntityBindingKey = (id: string) => `entity:${id}`;
export const getEventBindingKey = (id: string) => `event:${id}`;
export const getSoundControllerBindingKey = (id: string) =>
  `soundController:${id}`;
