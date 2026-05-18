import type { Entity } from "@/generated/ast";
import {
  createRootCtx,
  getEntityBinding,
  type ThreeJsGenerationCtx,
  type ThreeJsGenerationState,
} from "./shared";
import { buildEntityInstantiation } from "./entity-instantiation";

export function generateEntity(
  entity: Entity,
  ctx: ThreeJsGenerationCtx,
  state: ThreeJsGenerationState,
  binding: string,
  parentBinding?: string,
): string {
  return buildEntityInstantiation(entity, ctx, binding, parentBinding, {
    createChildCtx: (child, childCtx) => ({
      ...createRootCtx(child, childCtx.loweredProgram),
      generationState: childCtx.generationState,
      bindingPrefix: childCtx.bindingPrefix,
      currentRenderStatementId: { value: 0 },
      resolvedEntityBindings: childCtx.resolvedEntityBindings,
      resolvedStateBindings: childCtx.resolvedStateBindings,
      resolvedStateStringsBindings: childCtx.resolvedStateStringsBindings,
    }),
    governedOverlapFlags: state.overlapBooleanGovernedFlags,
    includeDeclarationSystems: true,
    registrations: {
      declarationInvocation: (line) => state.declarationInvocations.push(line),
      dragBooleanFlag: (line) => state.dragBooleanFlagRegistrations.push(line),
      dragHandlers: (line) => state.dragStartHandlerRegistrations.push(line),
      overlapLifecycle: (line) => state.overlapLifecycleRegistrations.push(line),
      touchBlock: (line) => state.touchBlockRegistrations.push(line),
      touchHandler: (line) => state.touchHandlerRegistrations.push(line),
      updateHandler: (line) => state.updateHandlerRegistrations.push(line),
    },
    resolveChildBinding: (child, childCtx) =>
      childCtx.bindingPrefix
        ? `${childCtx.bindingPrefix}_${getEntityBinding(child)}`
        : getEntityBinding(child),
  });
}
