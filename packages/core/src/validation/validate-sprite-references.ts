import { visitEntityTree } from "../compiler/entity-tree";
import type {
  CompiledInput,
  SemanticValidationError,
} from "./validation-types";

export const validateSpriteReferences = (
  data: CompiledInput,
): SemanticValidationError[] => {
  const errors: SemanticValidationError[] = [];
  const spriteIds = new Set((data.sprites ?? []).map((sprite) => sprite.id));

  visitEntityTree(data.root, (entity, entityPath) => {
    for (const [componentIndex, component] of (
      entity.components ?? []
    ).entries()) {
      if (component.type !== "sprite" || spriteIds.has(component.spriteId)) {
        continue;
      }

      errors.push({
        instancePath: `/${[...entityPath, "components", componentIndex, "spriteId"].join("/")}`,
        keyword: "spriteReferencesExist",
        message: `must reference an existing sprite id "${component.spriteId}"`,
        params: {
          spriteId: component.spriteId,
        },
        schemaPath: "#/spriteReferencesExist",
      });
    }
  });

  return errors;
};
