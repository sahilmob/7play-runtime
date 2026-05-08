export {
  BooleanExpr,
  Entity,
  Event,
  ScalarExpr,
  Schema,
  StringExpr,
  System,
  Vec2Expr,
} from "@7play/types";
export type { EntityInput } from "@7play/types";
export { collectEntitiesById, visitEntityTree } from "./entity-tree";
export { lowerToIR } from "./ir/lower-to-ir";
export { validateInput, type CompileFailure, type CompileIssue } from "./validation/validate-input";
