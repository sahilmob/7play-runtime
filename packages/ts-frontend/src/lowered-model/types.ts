import type { NamedValue } from "@/semantic-model/program";
import type { SemanticProgramModel } from "@/semantic-model";
import type { RuntimeOperation } from "@/runtime-ops";
import type { StateFieldCategory } from "@/analysis/program";

export type LoweredExpression =
  | { kind: "string-literal"; value: string }
  | { kind: "number-literal"; value: number }
  | { kind: "boolean-literal"; value: boolean }
  | { kind: "delta-time" }
  | { kind: "identifier"; name: string }
  | { kind: "resource"; resource: "model" | "prefab" | "sound" | "sprite"; name: string }
  | {
      kind: "state-access";
      storeKind: "state" | "fsm-context";
      entityName: string;
      stateKey: string;
      category?: StateFieldCategory;
      target?: LoweredExpression;
    }
  | {
      kind: "component-access";
      entityName: string;
      componentName: string;
      fieldKey: string;
      category?: StateFieldCategory;
      target?: LoweredExpression;
    }
  | { kind: "property-access"; target: LoweredExpression; property: string }
  | { kind: "unary"; operator: "!" | "-"; operand: LoweredExpression }
  | { kind: "binary"; operator: string; left: LoweredExpression; right: LoweredExpression }
  | {
      kind: "conditional";
      condition: LoweredExpression;
      whenTrue: LoweredExpression;
      whenFalse: LoweredExpression;
    }
  | { kind: "vector-constructor"; dimension: 2 | 3; args: LoweredExpression[] }
  | { kind: "array-literal"; items: LoweredExpression[] }
  | { kind: "element-access"; target: LoweredExpression; index: LoweredExpression }
  | {
      kind: "collection-runtime-object";
      collectionName: string;
      itemEntityName?: string;
      index: LoweredExpression;
    }
  | {
      kind: "named-runtime-object";
      worldEntityName: string;
      itemEntityName?: string;
    }
  | { kind: "parent-runtime-object" }
  | { kind: "helper-call"; helper: string; args: LoweredExpression[] }
  | {
      kind: "pipe-step";
      paramName: string;
      body: LoweredStatement[];
    }
  | {
      kind: "pipe-filter";
      paramName: string;
      predicate: LoweredExpression;
    }
  | {
      kind: "source-map";
      paramName: string;
      expression: LoweredExpression;
    }
  | {
      kind: "observe-callback";
      paramName: string;
      body: LoweredStatement[];
    }
  | {
      kind: "object-literal";
      entries: Array<
        | { kind: "property"; key: string; value: LoweredExpression }
        | { kind: "spread"; value: LoweredExpression }
      >;
    }
  | { kind: "raw"; text: string };

export type LoweredStateField = {
  name: string;
  category?: StateFieldCategory;
  initializer: LoweredExpression;
};

export type LoweredComponentOption = {
  name: string;
  value: LoweredExpression;
};

export type LoweredComponent = {
  kind: string;
  builtin: boolean;
  options: Map<string, LoweredComponentOption>;
};

export type LoweredDataComponent = {
  name: string;
  fields: LoweredStateField[];
};

export type LoweredStatement =
  | {
      kind: "if";
      condition: LoweredExpression;
      thenBody: LoweredStatement[];
      elseBody?: LoweredStatement[];
    }
  | {
      kind: "for";
      initializerDeclarations?: Array<{
        name: string;
        initializer?: LoweredExpression;
      }>;
      initializerText?: string;
      condition?: LoweredExpression;
      incrementorText?: string;
      body: LoweredStatement[];
    }
  | {
      kind: "for-of";
      itemName: string;
      iterable: LoweredExpression;
      body: LoweredStatement[];
    }
  | {
      kind: "const";
      name: string;
      initializer: LoweredExpression;
    }
  | {
      kind: "helper-call";
      helper: string;
      args: LoweredExpression[];
    }
  | {
      kind: "observe";
      source: LoweredExpression;
      callback: Extract<LoweredExpression, { kind: "observe-callback" }>;
    }
  | {
      kind: "state-assignment";
      storeKind: "state" | "fsm-context";
      entityName: string;
      stateKey?: string;
      category?: StateFieldCategory;
      target?: LoweredExpression;
      operator: string;
      value: LoweredExpression;
    }
  | {
      kind: "expression";
      expression: LoweredExpression;
    };

export type LoweredEntityTransformSurface = {
  pos: boolean;
  rotate: boolean;
  scale: boolean;
};

export type LoweredEntityInteractionSurface = {
  animation: boolean;
  dragSource: boolean;
  dropTarget: boolean;
  joystick: boolean;
  hasPointerTargetEvents: boolean;
};

export type LoweredEntityCanonicalStateBindings = {
  dragActive?: string;
  joystickActive?: string;
};

export type LoweredEntityRenderSurface = {
  model: boolean;
  raycastable: boolean;
  sprite: boolean;
  tint: boolean;
  visible: boolean;
};

export type LoweredEntityFeatures = {
  canonicalStateBindings: LoweredEntityCanonicalStateBindings;
  transforms: LoweredEntityTransformSurface;
  interactions: LoweredEntityInteractionSurface;
  render: LoweredEntityRenderSurface;
};

export type LoweredSystemModel = {
  name: string;
  body: LoweredStatement[];
  operations: RuntimeOperation[];
};

export type LoweredStateMachineLifecycleHandler = {
  state: string;
  body: LoweredStatement[];
  operations: RuntimeOperation[];
};

export type LoweredStateMachine = {
  initial: LoweredExpression;
  states: LoweredExpression;
  context?: LoweredExpression;
  onEnter: LoweredStateMachineLifecycleHandler[];
  onExit: LoweredStateMachineLifecycleHandler[];
  onUpdate: LoweredStateMachineLifecycleHandler[];
};

export type LoweredEntityModel = {
  name: string;
  path: string;
  parentName?: string;
  stateFields: LoweredStateField[];
  fsmContextFields: LoweredStateField[];
  components: LoweredComponent[];
  dataComponents: LoweredDataComponent[];
  onStart: LoweredSystemModel[];
  onUpdate: LoweredSystemModel[];
  fsm?: LoweredStateMachine;
  children: Map<string, LoweredEntityModel>;
  collections: Map<string, LoweredCollectionModel>;
  features: LoweredEntityFeatures;
};

export type LoweredCollectionModel = {
  name: string;
  path: string;
  targetName?: string;
  from?: LoweredExpression;
  with?: LoweredCollectionMapper;
  item: LoweredEntityModel;
};

export type LoweredCollectionMapper = {
  itemName?: string;
  indexName?: string;
  statements: LoweredStatement[];
  value: LoweredExpression;
};

export type LoweredProgramFeatures = {
  animation: boolean;
  drag: boolean;
  fsm: boolean;
  joystick: boolean;
  model: boolean;
  motion: boolean;
  observation: boolean;
  pointer: boolean;
  raycast: boolean;
  repeatedRender: boolean;
  sound: boolean;
  sprite: boolean;
  tint: boolean;
  transformWrites: boolean;
  touch: boolean;
  overlap: boolean;
};

export type LoweredRuntimeConfig = {
  background?: LoweredExpression;
  space?: LoweredExpression;
  debug?: {
    overlaps?: boolean;
    overlapsVerbose?: boolean;
    inspector?: boolean;
  };
  camera?: {
    target?: string;
    minX?: number;
    maxX?: number;
    minY?: number;
    maxY?: number;
    minZ?: number;
    maxZ?: number;
  };
  hud?: {
    joystick?: {
      base?: string;
      thumb?: string;
      size?: number;
    };
    tutorial?: {
      sprite?: string;
      frameWidth?: number;
      frameHeight?: number;
      speed?: number;
      initialDelay?: number;
      repeatDelay?: number;
      delay?: number;
    };
  };
};

export type LoweredTutorial = {
  name: string;
  target?: string;
  sprite?: string;
  frameWidth?: number;
  frameHeight?: number;
  speed?: number;
  initialDelay?: number;
  repeatDelay?: number;
  delay?: number;
  anchorJoystick?: boolean;
  visible?: boolean;
};

export type LoweredProgramModel = {
  source: SemanticProgramModel;
  root: LoweredEntityModel;
  prefabs: Map<string, LoweredEntityModel>;
  models: Map<string, NamedValue>;
  sprites: Map<string, NamedValue>;
  sounds: Map<string, NamedValue>;
  tutorials: LoweredTutorial[];
  config?: LoweredRuntimeConfig;
  features: LoweredProgramFeatures;
};
