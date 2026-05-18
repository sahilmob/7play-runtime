import type { ThreeJsGenerationState } from "./shared";

export function generateDispatchers(state: ThreeJsGenerationState): string {
  return [
    generateDeclarationInvocations(state),
    generateHandlerRegistrations(state),
    generateUpdateDispatcher(state),
    generateTouchDispatcher(state),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function generateDeclarationInvocations(state: ThreeJsGenerationState): string {
  return state.declarationInvocations.filter(Boolean).join("\n");
}

function generateHandlerRegistrations(state: ThreeJsGenerationState): string {
  return [
    ...state.updateHandlerRegistrations,
    ...state.touchHandlerRegistrations,
    ...state.touchBlockRegistrations,
    ...state.dragStartHandlerRegistrations,
    ...state.dragBooleanFlagRegistrations,
    ...state.dragMoveHandlerRegistrations,
    ...state.dragEndHandlerRegistrations,
    ...state.overlapBooleanFlagRegistrations,
    ...state.overlapLifecycleRegistrations,
  ]
    .filter(Boolean)
    .join("\n");
}

function generateUpdateDispatcher(state: ThreeJsGenerationState): string {
  if (state.updateHandlerRegistrations.length === 0) {
    return `const __runEntityUpdate = (_entity) => {};`;
  }

  return `const __runEntityUpdate = (entity) => { __runEntityUpdateSystem(entity); };`;
}

function generateTouchDispatcher(state: ThreeJsGenerationState): string {
  if (state.touchHandlerRegistrations.length === 0) {
    return "";
  }

  return "";
}
