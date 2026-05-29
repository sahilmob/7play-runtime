import {
  ElementAccessExpression,
  FunctionExpression,
  Node,
  PropertyAccessExpression,
  SyntaxKind,
  type ArrowFunction,
  type Expression,
  type ObjectLiteralExpression,
} from "ts-morph";
import { parseObservablePipeExpression } from "@/lib/observable-chain";
import { getPropertyAccessChain } from "@/lib/property-access";
import type { SemanticEntityModel } from "@/semantic-model";
import type { LoweredExpression, LoweredStateField } from "./types";
import { extendLoweringNames, type LoweringNames } from "./shared";

export function lowerExpression(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  const parsedObservablePipe = parseObservablePipeExpression(expression);
  if (parsedObservablePipe) {
    return lowerObservablePipeExpression(parsedObservablePipe, entity, names);
  }

  if (Node.isStringLiteral(expression) || Node.isNoSubstitutionTemplateLiteral(expression)) {
    return { kind: "string-literal", value: expression.getLiteralText() };
  }

  if (Node.isNumericLiteral(expression)) {
    return { kind: "number-literal", value: Number(expression.getText()) };
  }

  if (
    expression.getKind() === SyntaxKind.TrueKeyword ||
    expression.getKind() === SyntaxKind.FalseKeyword
  ) {
    return { kind: "boolean-literal", value: expression.getKind() === SyntaxKind.TrueKeyword };
  }

  if (Node.isIdentifier(expression)) {
    const name = expression.getText();
    if (name === "self") {
      return { kind: "identifier", name: "self" };
    }
    if (name === "world") {
      return { kind: "identifier", name: "world" };
    }
    if (name === "dt") {
      return { kind: "delta-time" };
    }
    if (names.localBindings?.has(name)) {
      return { kind: "identifier", name };
    }
    if (names.modelNames.has(name)) {
      return { kind: "resource", resource: "model", name };
    }
    if (names.prefabNames.has(name)) {
      return { kind: "resource", resource: "prefab", name };
    }
    if (names.spriteNames.has(name)) {
      return { kind: "resource", resource: "sprite", name };
    }
    if (names.soundNames.has(name)) {
      return { kind: "resource", resource: "sound", name };
    }
    return { kind: "identifier", name };
  }

  if (Node.isParenthesizedExpression(expression)) {
    return lowerExpression(expression.getExpression(), entity, names);
  }

  if (Node.isPrefixUnaryExpression(expression)) {
    const operator = expression.getOperatorToken() === SyntaxKind.ExclamationToken ? "!" : "-";
    return {
      kind: "unary",
      operator,
      operand: lowerExpression(expression.getOperand(), entity, names),
    };
  }

  if (Node.isBinaryExpression(expression)) {
    return {
      kind: "binary",
      operator: expression.getOperatorToken().getText(),
      left: lowerExpression(expression.getLeft(), entity, names),
      right: lowerExpression(expression.getRight(), entity, names),
    };
  }

  if (Node.isConditionalExpression(expression)) {
    return {
      kind: "conditional",
      condition: lowerExpression(expression.getCondition(), entity, names),
      whenTrue: lowerExpression(expression.getWhenTrue(), entity, names),
      whenFalse: lowerExpression(expression.getWhenFalse(), entity, names),
    };
  }

  if (Node.isPropertyAccessExpression(expression)) {
    const chain = getPropertyAccessChain(expression);
    if (chain?.[0] === "prefabs" && chain.length === 2 && names.prefabNames.has(chain[1]!)) {
      return {
        kind: "resource",
        resource: "prefab",
        name: chain[1]!,
      };
    }
    if (chain?.[0] === "world" && chain.length === 2) {
      const collectionInfo = names.analysis?.collectionsByName?.get(chain[1]!);
      return {
        kind: "named-runtime-object",
        worldEntityName: chain[1]!,
        itemEntityName: collectionInfo?.itemEntityName ?? chain[1]!,
      };
    }
    if (chain?.[0] === "self" && chain[1] === "parent" && chain.length === 2) {
      return { kind: "parent-runtime-object" };
    }
    const componentTarget = getComponentAccessTarget(expression, entity, names);
    if (componentTarget?.componentName && componentTarget.fieldKey) {
      return {
        kind: "component-access",
        entityName: componentTarget.entityName,
        componentName: componentTarget.componentName,
        fieldKey: componentTarget.fieldKey,
        category: componentTarget.category,
        target: componentTarget.target,
      };
    }
    const stateTarget = getStateAssignmentTarget(expression, entity, names);
    if (stateTarget?.stateKey) {
      return {
        kind: "state-access",
        storeKind: stateTarget.storeKind,
        entityName: stateTarget.entityName,
        stateKey: stateTarget.stateKey,
        category: stateTarget.category,
        target: stateTarget.target,
      };
    }
    return {
      kind: "property-access",
      target: lowerExpression(expression.getExpression(), entity, names),
      property: expression.getName(),
    };
  }

  if (Node.isCallExpression(expression) && Node.isIdentifier(expression.getExpression())) {
    const helper = expression.getExpression().getText();
    if (helper === "query" || helper === "queryChanges" || helper === "overlapChanges") {
      const loweredArgs = expression.getArguments().flatMap((arg, index) => {
        if (
          helper !== "overlapChanges" &&
          index === 1 &&
          (Node.isArrowFunction(arg) || Node.isFunctionExpression(arg))
        ) {
          return [lowerQueryPredicate(arg, entity, names)];
        }
        if (Node.isExpression(arg)) {
          return [lowerExpression(arg, entity, names)];
        }
        return [];
      });
      return {
        kind: "helper-call",
        helper,
        args: loweredArgs,
      };
    }
    if (helper === "filter" && expression.getArguments().length === 2) {
      const [sourceArg, predicateArg] = expression.getArguments();
      const loweredArgs: LoweredExpression[] = [];
      if (sourceArg && Node.isExpression(sourceArg)) {
        loweredArgs.push(lowerExpression(sourceArg, entity, names));
      }
      if (
        predicateArg &&
        (Node.isArrowFunction(predicateArg) || Node.isFunctionExpression(predicateArg))
      ) {
        loweredArgs.push(lowerQueryPredicate(predicateArg, entity, names));
      }
      return {
        kind: "helper-call",
        helper,
        args: loweredArgs,
      };
    }
    if (helper === "map" && expression.getArguments().length === 2) {
      const [sourceArg, mapperArg] = expression.getArguments();
      const loweredArgs: LoweredExpression[] = [];
      if (sourceArg && Node.isExpression(sourceArg)) {
        loweredArgs.push(lowerExpression(sourceArg, entity, names));
      }
      if (mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))) {
        loweredArgs.push(lowerSourceMapper(mapperArg, entity, names));
      } else if (mapperArg && Node.isExpression(mapperArg)) {
        loweredArgs.push(lowerExpression(mapperArg, entity, names));
      }
      return {
        kind: "helper-call",
        helper,
        args: loweredArgs,
      };
    }
    const args = expression.getArguments().flatMap((arg) => {
      if (Node.isExpression(arg)) {
        return [lowerExpression(arg, entity, names)];
      }
      return [];
    });
    if (helper === "vec2" || helper === "vec3") {
      return {
        kind: "vector-constructor",
        dimension: helper === "vec3" ? 3 : 2,
        args,
      };
    }
    return {
      kind: "helper-call",
      helper,
      args,
    };
  }

  if (Node.isArrayLiteralExpression(expression)) {
    return {
      kind: "array-literal",
      items: expression
        .getElements()
        .filter(Node.isExpression)
        .map((item) => lowerExpression(item, entity, names)),
    };
  }

  if (Node.isElementAccessExpression(expression)) {
    const runtimeObject = getRuntimeObjectAccess(expression);
    if (runtimeObject) {
      return {
        kind: "collection-runtime-object",
        collectionName: runtimeObject.collectionName,
        itemEntityName: names.analysis?.collectionsByName?.get(runtimeObject.collectionName)
          ?.itemEntityName,
        index: lowerExpression(runtimeObject.indexExpression, entity, names),
      };
    }
    return {
      kind: "element-access",
      target: lowerExpression(expression.getExpression(), entity, names),
      index: lowerExpression(expression.getArgumentExpressionOrThrow(), entity, names),
    };
  }

  if (Node.isObjectLiteralExpression(expression)) {
    return lowerObjectLiteral(expression, entity, names);
  }

  return { kind: "raw", text: expression.getText() };
}

function lowerObservablePipeExpression(
  parsed: Exclude<ReturnType<typeof parseObservablePipeExpression>, null>,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  let source = lowerExpression(parsed.source, entity, names);
  for (const operator of parsed.operators) {
    const callee = operator.getExpression();
    if (!Node.isIdentifier(callee)) {
      continue;
    }
    const helper = callee.getText();
    if (helper === "filter") {
      const predicateArg = operator.getArguments()[0];
      source = {
        kind: "helper-call",
        helper,
        args: [
          source,
          predicateArg &&
          (Node.isArrowFunction(predicateArg) || Node.isFunctionExpression(predicateArg))
            ? lowerQueryPredicate(predicateArg, entity, names)
            : { kind: "raw", text: "undefined" },
        ],
      };
      continue;
    }
    if (helper === "map") {
      const mapperArg = operator.getArguments()[0];
      source = {
        kind: "helper-call",
        helper,
        args: [
          source,
          mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))
            ? lowerSourceMapper(mapperArg, entity, names)
            : mapperArg && Node.isExpression(mapperArg)
              ? lowerExpression(mapperArg, entity, names)
              : { kind: "raw", text: "undefined" },
        ],
      };
      continue;
    }
    if (helper === "concatMap") {
      const mapperArg = operator.getArguments()[0];
      source = {
        kind: "helper-call",
        helper,
        args: [
          source,
          mapperArg && (Node.isArrowFunction(mapperArg) || Node.isFunctionExpression(mapperArg))
            ? lowerSourceMapper(mapperArg, entity, names)
            : mapperArg && Node.isExpression(mapperArg)
              ? lowerExpression(mapperArg, entity, names)
              : { kind: "raw", text: "undefined" },
        ],
      };
      continue;
    }
    if (helper === "shareLatest") {
      source = {
        kind: "helper-call",
        helper,
        args: [source],
      };
      continue;
    }
    source = {
      kind: "helper-call",
      helper,
      args: [
        source,
        ...operator
          .getArguments()
          .filter(Node.isExpression)
          .map((arg) => lowerExpression(arg, entity, names)),
      ],
    };
  }
  return source;
}

function getComponentAccessTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): {
  entityName: string;
  componentName?: string;
  fieldKey?: string;
  category?: LoweredStateField["category"];
  target?: LoweredExpression;
} | null {
  if (!Node.isPropertyAccessExpression(expression)) {
    return null;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return null;
  }

  if (chain[0] === "self" && chain[1] === "components" && chain[2] && chain[3]) {
    return {
      entityName: entity.entity.name,
      componentName: chain[2],
      fieldKey: chain[3],
      category: entity.componentFields.get(chain[2])?.get(chain[3])?.category,
    };
  }

  if (
    chain[0] === "self" &&
    chain[1] === "parent" &&
    chain[2] === "components" &&
    chain[3] &&
    chain[4]
  ) {
    return {
      entityName: entity.entity.parent?.name ?? "parent",
      componentName: chain[3],
      fieldKey: chain[4],
      category: entity.entity.parent?.componentFields.get(chain[3])?.get(chain[4]),
      target: { kind: "parent-runtime-object" },
    };
  }

  if (chain[0] === "world" && chain[1] && chain[2] === "components" && chain[3] && chain[4]) {
    const currentEntity = names.entitiesByName.get(chain[1]);
    return {
      entityName: chain[1],
      componentName: chain[3],
      fieldKey: chain[4],
      category: currentEntity?.componentFields.get(chain[3])?.get(chain[4]),
      target: {
        kind: "named-runtime-object",
        worldEntityName: chain[1],
        itemEntityName: chain[1],
      },
    };
  }

  if (chain[1] === "components" && chain[2] && chain[3]) {
    const rootCategory = chain[0] ? names.localBindings?.has(chain[0]) : false;
    if (!rootCategory) {
      return null;
    }
  }

  return getCollectionComponentAccessTarget(expression, entity, names);
}

function getCollectionComponentAccessTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): {
  entityName: string;
  componentName?: string;
  fieldKey?: string;
  category?: LoweredStateField["category"];
  target?: LoweredExpression;
} | null {
  if (!Node.isPropertyAccessExpression(expression) || expression.getName() === "components") {
    return null;
  }

  const fieldAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(fieldAccess)) {
    return null;
  }
  const componentAccess = fieldAccess.getExpression();
  if (
    !Node.isPropertyAccessExpression(componentAccess) ||
    componentAccess.getName() !== "components"
  ) {
    return null;
  }
  const collectionTarget = componentAccess.getExpression();
  if (!Node.isElementAccessExpression(collectionTarget)) {
    return null;
  }

  const runtimeObject = getRuntimeObjectAccess(collectionTarget);
  if (!runtimeObject) {
    return null;
  }

  const collectionInfo = names.analysis?.collectionsByName?.get(runtimeObject.collectionName);
  return {
    entityName: runtimeObject.collectionName,
    componentName: fieldAccess.getName(),
    fieldKey: expression.getName(),
    category: collectionInfo?.itemComponentFields
      .get(fieldAccess.getName())
      ?.get(expression.getName()),
    target: {
      kind: "collection-runtime-object",
      collectionName: runtimeObject.collectionName,
      itemEntityName: collectionInfo?.itemEntityName,
      index: lowerExpression(runtimeObject.indexExpression, entity as SemanticEntityModel, names),
    },
  };
}

export function lowerQueryPredicate(
  fn: ArrowFunction | FunctionExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  const paramName = fn.getParameters()[0]?.getName() ?? "value";
  const scopedNames = extendLoweringNames(names, [paramName]);
  const body = fn.getBody();
  return {
    kind: "pipe-filter",
    paramName,
    predicate:
      body && Node.isExpression(body)
        ? lowerExpression(body, entity, scopedNames)
        : ({ kind: "raw", text: "false" } satisfies LoweredExpression),
  };
}

export function lowerSourceMapper(
  fn: ArrowFunction | FunctionExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  const paramName = fn.getParameters()[0]?.getName() ?? "value";
  const scopedNames = extendLoweringNames(names, [paramName]);
  const body = fn.getBody();
  return {
    kind: "source-map",
    paramName,
    expression:
      body && Node.isExpression(body)
        ? lowerExpression(body, entity, scopedNames)
        : ({ kind: "raw", text: "undefined" } satisfies LoweredExpression),
  };
}

function lowerObjectLiteral(
  expression: ObjectLiteralExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  const entries: Extract<LoweredExpression, { kind: "object-literal" }>["entries"] = [];

  for (const property of expression.getProperties()) {
    if (Node.isPropertyAssignment(property)) {
      const initializer = property.getInitializer();
      entries.push({
        kind: "property",
        key: property.getName(),
        value: initializer
          ? lowerExpression(initializer, entity, names)
          : ({ kind: "raw", text: "undefined" } satisfies LoweredExpression),
      });
      continue;
    }

    if (Node.isShorthandPropertyAssignment(property)) {
      entries.push({
        kind: "property",
        key: property.getName(),
        value: lowerExpression(property.getNameNode(), entity, names),
      });
      continue;
    }

    if (Node.isSpreadAssignment(property)) {
      const spreadExpression = property.getExpression();
      if (spreadExpression) {
        entries.push({
          kind: "spread",
          value: lowerExpression(spreadExpression, entity, names),
        });
      }
    }
  }

  return {
    kind: "object-literal",
    entries,
  };
}

export function getStateAssignmentTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): {
  storeKind: "state" | "fsm-context";
  entityName: string;
  stateKey?: string;
  category?: LoweredStateField["category"];
  target?: LoweredExpression;
} | null {
  if (!Node.isPropertyAccessExpression(expression)) {
    return null;
  }

  const collectionStateTarget = getCollectionStateAssignmentTarget(expression, entity, names);
  if (collectionStateTarget?.stateKey) {
    return collectionStateTarget;
  }

  const aliasedStateTarget = getAliasedStateAssignmentTarget(expression, entity, names);
  if (aliasedStateTarget?.stateKey) {
    return aliasedStateTarget;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return null;
  }

  if (chain[0] === "self" && chain[1] === "state" && chain[2]) {
    const field = entity.stateFields.get(chain[2]);
    return {
      storeKind: "state",
      entityName: entity.entity.name,
      stateKey: chain[2],
      category: field?.category,
    };
  }

  if (chain[0] === "self" && chain[1] === "parent" && chain[2] === "state" && chain[3]) {
    const field = entity.entity.parent?.stateFields.get(chain[3]);
    return {
      storeKind: "state",
      entityName: entity.entity.parent?.name ?? "parent",
      stateKey: chain[3],
      category: field,
      target: { kind: "parent-runtime-object" },
    };
  }

  if (chain[0] === "self" && chain[1] === "fsm" && chain[2] === "context" && chain[3]) {
    const field = entity.fsmContextFields.get(chain[3]);
    return {
      storeKind: "fsm-context",
      entityName: entity.entity.name,
      stateKey: chain[3],
      category: field?.category,
    };
  }

  if (
    chain[0] === "self" &&
    chain[1] === "parent" &&
    chain[2] === "fsm" &&
    chain[3] === "context" &&
    chain[4]
  ) {
    const field = entity.entity.parent
      ? names.analysis?.entitiesByName
          .get(entity.entity.parent.name)
          ?.fsmContextFields.get(chain[4])
      : undefined;
    return {
      storeKind: "fsm-context",
      entityName: entity.entity.parent?.name ?? "parent",
      stateKey: chain[4],
      category: field,
      target: { kind: "parent-runtime-object" },
    };
  }

  if (chain[0] === "world" && chain[1] && chain[2] === "state" && chain[3]) {
    const currentEntity = names.entitiesByName.get(chain[1]);
    return {
      storeKind: "state",
      entityName: chain[1],
      stateKey: chain[3],
      category: currentEntity?.stateFields.get(chain[3]),
      target: {
        kind: "named-runtime-object",
        worldEntityName: chain[1],
        itemEntityName: chain[1],
      },
    };
  }

  if (
    chain[0] === "world" &&
    chain[1] &&
    chain[2] === "fsm" &&
    chain[3] === "context" &&
    chain[4]
  ) {
    const currentEntity = names.entitiesByName.get(chain[1]);
    return {
      storeKind: "fsm-context",
      entityName: chain[1],
      stateKey: chain[4],
      category: currentEntity?.fsmContextFields.get(chain[4]),
      target: {
        kind: "named-runtime-object",
        worldEntityName: chain[1],
        itemEntityName: chain[1],
      },
    };
  }

  return null;
}

function getRuntimeObjectAccess(
  expression: ElementAccessExpression,
): { collectionName: string; indexExpression: Expression } | null {
  const target = expression.getExpression();
  const indexExpression = expression.getArgumentExpression();
  if (!indexExpression || !Node.isPropertyAccessExpression(target)) {
    return null;
  }

  const chain = getPropertyAccessChain(target);
  if (!chain || chain[0] !== "world" || chain.length !== 2) {
    return null;
  }

  return {
    collectionName: chain[1]!,
    indexExpression,
  };
}

function getCollectionStateAssignmentTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): {
  storeKind: "state" | "fsm-context";
  entityName: string;
  stateKey?: string;
  category?: LoweredStateField["category"];
  target?: LoweredExpression;
} | null {
  if (
    !Node.isPropertyAccessExpression(expression) ||
    expression.getName() === "state" ||
    expression.getName() === "context"
  ) {
    return null;
  }

  const storeAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(storeAccess)) {
    return null;
  }
  const fsmTarget =
    storeAccess.getName() === "context" &&
    Node.isPropertyAccessExpression(storeAccess.getExpression())
      ? (storeAccess.getExpression() as PropertyAccessExpression)
      : null;
  const storeKind =
    storeAccess.getName() === "state"
      ? "state"
      : fsmTarget?.getNameNode().getText() === "fsm"
        ? "fsm-context"
        : null;
  if (!storeKind) {
    return null;
  }
  const collectionTarget =
    storeKind === "state"
      ? storeAccess.getExpression()
      : (storeAccess.getExpression() as PropertyAccessExpression).getExpression();
  const runtimeObject = Node.isElementAccessExpression(collectionTarget)
    ? getRuntimeObjectAccess(collectionTarget)
    : null;
  if (!runtimeObject) {
    return null;
  }

  const collectionInfo = names.analysis?.collectionsByName?.get(runtimeObject.collectionName);
  return {
    storeKind,
    entityName: collectionInfo?.itemEntityName ?? runtimeObject.collectionName,
    stateKey: expression.getName(),
    category:
      storeKind === "state"
        ? collectionInfo?.itemStateFields.get(expression.getName())
        : collectionInfo?.itemFsmContextFields?.get(expression.getName()),
    target: {
      kind: "collection-runtime-object",
      collectionName: runtimeObject.collectionName,
      itemEntityName: collectionInfo?.itemEntityName,
      index: lowerExpression(runtimeObject.indexExpression, entity, names),
    },
  };
}

function getAliasedStateAssignmentTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): {
  storeKind: "state" | "fsm-context";
  entityName: string;
  stateKey?: string;
  category?: LoweredStateField["category"];
  target?: LoweredExpression;
} | null {
  if (
    !Node.isPropertyAccessExpression(expression) ||
    expression.getName() === "state" ||
    expression.getName() === "context"
  ) {
    return null;
  }

  const storeAccess = expression.getExpression();
  if (!Node.isPropertyAccessExpression(storeAccess)) {
    return null;
  }
  const fsmTarget =
    storeAccess.getName() === "context" &&
    Node.isPropertyAccessExpression(storeAccess.getExpression())
      ? (storeAccess.getExpression() as PropertyAccessExpression)
      : null;
  const storeKind =
    storeAccess.getName() === "state"
      ? "state"
      : fsmTarget?.getNameNode().getText() === "fsm"
        ? "fsm-context"
        : null;
  if (!storeKind) {
    return null;
  }

  const aliasTarget =
    storeKind === "state"
      ? storeAccess.getExpression()
      : (storeAccess.getExpression() as PropertyAccessExpression).getExpression();
  if (!Node.isIdentifier(aliasTarget)) {
    return null;
  }

  const aliasName = aliasTarget.getText();
  if (!names.localBindings?.has(aliasName)) {
    return null;
  }

  return {
    storeKind,
    entityName: aliasName,
    stateKey: expression.getName(),
    target: lowerExpression(storeAccess, entity, names),
  };
}
