import { visitEntityTree } from "../compiler/entity-tree";
import type {
  CompiledInput,
  SemanticValidationError,
} from "./validation-types";

export const validateEntityIds = (
  data: CompiledInput,
): SemanticValidationError[] => {
  const errors: SemanticValidationError[] = [];
  const entityIdPaths = new Map<string, Array<string | number>>();

  visitEntityTree(data.root, (entity, path) => {
    const existingPath = entityIdPaths.get(entity.id);

    if (!existingPath) {
      entityIdPaths.set(entity.id, path);
      return;
    }

    errors.push({
      instancePath: `/${[...path, "id"].join("/")}`,
      keyword: "entityIdsUnique",
      message: `must use a globally unique entity id "${entity.id}"`,
      params: {
        entityId: entity.id,
        firstSeenAt: `/${[...existingPath, "id"].join("/")}`,
      },
      schemaPath: "#/entityIdsUnique",
    });
  });

  return errors;
};
