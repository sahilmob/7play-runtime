import { ArrowFunction, FunctionExpression, Node, type Expression, type Statement } from "ts-morph";

import type {
  SemanticComponent,
  SemanticEntityModel,
  SemanticStateMachine,
  SemanticSystem,
} from "@/semantic-model";
import { getPropertyAccessChain } from "@/lib/property-access";
import { extractSystemRuntimeOperations } from "@/runtime-ops";
import { lowerExpression } from "./expressions";
import type { LoweringNames } from "./shared";
import { extendLoweringNames } from "./shared";
import { lowerStatementList } from "./statements";
import { lowerFunctionBody } from "./statements";
import type {
  LoweredComponent,
  LoweredComponentOption,
  LoweredCollectionModel,
  LoweredCollectionMapper,
  LoweredDataComponent,
  LoweredEntityFeatures,
  LoweredEntityModel,
  LoweredStateMachine,
  LoweredStateMachineLifecycleHandler,
  LoweredSystemModel,
} from "./types";

export function buildLoweredEntityModel(
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredEntityModel {
  return {
    name: entity.entity.name,
    path: entity.entity.path,
    parentName: entity.entity.parent?.name,
    stateFields: [...entity.stateFields.values()].map((field) => ({
      name: field.name,
      category: field.category,
      initializer: lowerExpression(field.initializer, entity, names),
    })),
    fsmContextFields: [...entity.fsmContextFields.values()].map((field) => ({
      name: field.name,
      category: field.category,
      initializer: lowerExpression(field.initializer, entity, names),
    })),
    components: [...entity.components.values()].map((component) =>
      lowerComponent(component, entity, names),
    ),
    dataComponents: [...entity.componentFields.entries()].map(([name, fields]) =>
      lowerDataComponent(name, fields, entity, names),
    ),
    onStart: [...entity.onStart.values()].map((system) => lowerSystem(system, entity, names)),
    onUpdate: [...entity.onUpdate.values()].map((system) => lowerSystem(system, entity, names)),
    fsm: entity.fsm ? lowerStateMachine(entity.fsm, entity, names) : undefined,
    children: new Map(
      [...entity.children.entries()].map(([name, child]) => [
        name,
        buildLoweredEntityModel(child, names),
      ]),
    ),
    collections: new Map(
      [...entity.collections.entries()].map(([name, collection]) => [
        name,
        lowerCollection(collection, entity, names),
      ]),
    ),
    features: collectEntityFeatures(entity),
  };
}

function lowerStateMachine(
  fsm: SemanticStateMachine,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStateMachine {
  return {
    initial: lowerExpression(fsm.initial!, entity, names),
    states: lowerExpression(fsm.states!, entity, names),
    context: fsm.context ? lowerExpression(fsm.context, entity, names) : undefined,
    onEnter: [...fsm.onEnter.values()].map((handler) =>
      lowerStateMachineLifecycleHandler(handler, entity, names),
    ),
    onExit: [...fsm.onExit.values()].map((handler) =>
      lowerStateMachineLifecycleHandler(handler, entity, names),
    ),
    onUpdate: [...fsm.onUpdate.values()].map((handler) =>
      lowerStateMachineLifecycleHandler(handler, entity, names),
    ),
  };
}

function lowerStateMachineLifecycleHandler(
  handler: SemanticSystem,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredStateMachineLifecycleHandler {
  return {
    state: handler.name,
    body: lowerFunctionBody(handler.fn, entity, names),
    operations: extractSystemRuntimeOperations(handler, entity.entity.name),
  };
}

function lowerCollection(
  collection: import("@/semantic-model/types").SemanticCollectionModel,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredCollectionModel {
  return {
    name: collection.name,
    path: collection.path,
    targetName: collection.targetName,
    from: collection.from ? lowerExpression(collection.from, entity, names) : undefined,
    with: collection.with ? lowerCollectionMapper(collection.with, entity, names) : undefined,
    item: buildLoweredEntityModel(collection.item, names),
  };
}

function lowerCollectionMapper(
  mapper: ArrowFunction | FunctionExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredCollectionMapper {
  const params = mapper.getParameters();
  const itemName = params[0]?.getName();
  const indexName = params[1]?.getName();
  const mapperNames = extendLoweringNames(
    names,
    [itemName, indexName].filter((name): name is string => !!name),
  );
  const body = mapper.getBody();
  const value = Node.isExpression(body)
    ? lowerExpression(body, entity, mapperNames)
    : lowerCollectionMapperBlock(body, entity, mapperNames);

  return {
    itemName,
    indexName,
    statements: Node.isBlock(body)
      ? lowerCollectionMapperStatements(body.getStatements(), entity, mapperNames)
      : [],
    value,
  };
}

function lowerCollectionMapperBlock(body: Node, entity: SemanticEntityModel, names: LoweringNames) {
  if (!Node.isBlock(body)) {
    return { kind: "raw", text: "undefined" } as const;
  }

  const returnStatement = body.getStatements().find(Node.isReturnStatement);
  const expression = returnStatement?.getExpression();
  if (!expression) {
    return { kind: "raw", text: "undefined" } as const;
  }

  return lowerExpression(expression, entity, names);
}

function lowerCollectionMapperStatements(
  statements: Statement[],
  entity: SemanticEntityModel,
  names: LoweringNames,
) {
  return lowerStatementList(
    statements.filter((statement) => !Node.isReturnStatement(statement)),
    entity,
    names,
  );
}

function lowerComponent(
  component: SemanticComponent,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredComponent {
  return {
    kind: component.kind,
    builtin: component.builtin,
    options: new Map(
      [...component.options.entries()].map(([name, option]) => [
        name,
        {
          name,
          value: lowerExpression(option.initializer, entity, names),
        } satisfies LoweredComponentOption,
      ]),
    ),
  };
}

function lowerDataComponent(
  name: string,
  fields: Map<string, import("@/semantic-model").SemanticStateField>,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredDataComponent {
  return {
    name,
    fields: [...fields.values()].map((field) => ({
      name: field.name,
      category: field.category,
      initializer: lowerExpression(field.initializer, entity, names),
    })),
  };
}

function lowerSystem(
  system: SemanticSystem,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredSystemModel {
  return {
    name: system.name,
    body: lowerFunctionBody(system.fn, entity, names),
    operations: extractSystemRuntimeOperations(system, entity.entity.name),
  };
}

function collectEntityFeatures(entity: SemanticEntityModel): LoweredEntityFeatures {
  const components = [...entity.components.values()];
  const dragComponent = components.find((component) => component.kind === "draggable");
  const joystickComponent = components.find((component) => component.kind === "joystick");
  const dragActive = getSelfStateBindingName(dragComponent?.options.get("dragging")?.initializer);
  const joystickActive = getSelfStateBindingName(
    joystickComponent?.options.get("moving")?.initializer,
  );

  return {
    canonicalStateBindings: {
      dragActive,
      joystickActive,
    },
    transforms: {
      pos: hasComponent(components, "pos"),
      rotate: hasComponent(components, "rotate"),
      scale: hasComponent(components, "scale"),
    },
    interactions: {
      animation: hasComponent(components, "animate"),
      dragSource: hasComponent(components, "draggable"),
      dropTarget: hasComponent(components, "droppable"),
      joystick: hasComponent(components, "joystick"),
      hasPointerTargetEvents: false,
    },
    render: {
      model: hasComponent(components, "model"),
      raycastable: hasComponent(components, "raycastable"),
      sprite: hasComponent(components, "sprite"),
      tint: hasComponent(components, "tint"),
      visible: hasComponent(components, "visible"),
    },
  };
}

function getSelfStateBindingName(expression: Expression | undefined): string | undefined {
  if (!expression || !Node.isPropertyAccessExpression(expression)) {
    return undefined;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain || chain[0] !== "self" || chain[1] !== "state" || !chain[2]) {
    return undefined;
  }

  return chain[2];
}

function hasComponent(
  components: readonly SemanticComponent[],
  kind: SemanticComponent["kind"],
): boolean {
  return components.some((component) => component.kind === kind);
}
