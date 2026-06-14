import { Node, PropertyName } from "ts-morph";

export const getCleanNodeName = (nameNode: PropertyName) => {
  return Node.isStringLiteral(nameNode) ? nameNode.getLiteralValue() : nameNode.getText();
};
