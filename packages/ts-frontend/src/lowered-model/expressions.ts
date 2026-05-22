import { Node, SyntaxKind, type Expression, type ObjectLiteralExpression } from "ts-morph";
import type { SemanticEntityModel } from "@/semantic-model";
import type { LoweredExpression, LoweredStateField } from "./types";
import type { LoweringNames } from "./shared";

export function lowerExpression(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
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
      return { kind: "identifier", name: entity.entity.name };
    }
    if (name === "world") {
      return { kind: "identifier", name: "world" };
    }
    if (name === "dt") {
      return { kind: "delta-time" };
    }
    if (name === "pointer") {
      return { kind: "pointer" };
    }
    if (names.modelNames.has(name)) {
      return { kind: "resource", resource: "model", name };
    }
    if (names.prefabNames.has(name)) {
      return { kind: "resource", resource: "prefab", name };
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
    if (chain?.[0] === "world" && chain.length === 2) {
      return { kind: "identifier", name: chain[1]! };
    }
    if (chain?.[0] === "pointer") {
      const axis = chain[1];
      if (axis === "x" || axis === "y" || axis === "z") {
        return {
          kind: "pointer-axis",
          axis,
        };
      }
    }

    const stateTarget = getStateAssignmentTarget(expression, entity, names);
    if (stateTarget?.stateKey) {
      return {
        kind: "state-access",
        entityName: stateTarget.entityName,
        stateKey: stateTarget.stateKey,
        category: stateTarget.category,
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
    const args = expression
      .getArguments()
      .filter(Node.isExpression)
      .map((arg) => lowerExpression(arg, entity, names));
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

function lowerObjectLiteral(
  expression: ObjectLiteralExpression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): LoweredExpression {
  return {
    kind: "object-literal",
    entries: expression.getProperties().flatMap((property) => {
      if (Node.isPropertyAssignment(property)) {
        const initializer = property.getInitializer();
        return [
          {
            key: property.getName(),
            value: initializer
              ? lowerExpression(initializer, entity, names)
              : ({ kind: "raw", text: "undefined" } satisfies LoweredExpression),
          },
        ];
      }

      if (Node.isShorthandPropertyAssignment(property)) {
        return [
          {
            key: property.getName(),
            value: lowerExpression(property.getNameNode(), entity, names),
          },
        ];
      }

      return [];
    }),
  };
}

export function getStateAssignmentTarget(
  expression: Expression,
  entity: SemanticEntityModel,
  names: LoweringNames,
): { entityName: string; stateKey?: string; category?: LoweredStateField["category"] } | null {
  if (!Node.isPropertyAccessExpression(expression)) {
    return null;
  }

  const chain = getPropertyAccessChain(expression);
  if (!chain) {
    return null;
  }

  if (chain[0] === "self" && chain[1] === "state" && chain[2]) {
    const field = entity.stateFields.get(chain[2]);
    return {
      entityName: entity.entity.name,
      stateKey: chain[2],
      category: field?.category,
    };
  }

  if (chain[0] === "world" && chain[1] && chain[2] === "state" && chain[3]) {
    const currentEntity = names.entitiesByName.get(chain[1]);
    return {
      entityName: chain[1],
      stateKey: chain[3],
      category: currentEntity?.stateFields.get(chain[3]),
    };
  }

  return null;
}

export function getPropertyAccessChain(
  expression: import("ts-morph").PropertyAccessExpression,
): string[] | null {
  const segments: string[] = [expression.getName()];
  let current = expression.getExpression();
  while (Node.isPropertyAccessExpression(current)) {
    segments.unshift(current.getName());
    current = current.getExpression();
  }
  if (!Node.isIdentifier(current)) {
    return null;
  }
  segments.unshift(current.getText());
  return segments;
}
