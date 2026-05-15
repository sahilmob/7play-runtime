import type { ThreeJsGenerationState } from "./shared";

export function generateDispatchers(state: ThreeJsGenerationState): string {
  return [
    generateHandlerRegistrations(state),
    generateUpdateDispatcher(state),
    generateTouchDispatcher(state),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function generateHandlerRegistrations(state: ThreeJsGenerationState): string {
  return [
    ...state.updateHandlerRegistrations,
    ...state.touchHandlerRegistrations,
    ...state.dragStartHandlerRegistrations,
    ...state.dragMoveHandlerRegistrations,
    ...state.dragEndHandlerRegistrations,
  ]
    .filter(Boolean)
    .join("\n");
}

function generateUpdateDispatcher(state: ThreeJsGenerationState): string {
  if (state.updateHandlerRegistrations.length === 0) {
    return `const __runEntityUpdate = (_entity) => {};`;
  }

  return `const __runEntityUpdate = (entity) => { __updateHandlers[entity]?.(); };`;
}

function generateTouchDispatcher(state: ThreeJsGenerationState): string {
  if (state.touchHandlerRegistrations.length === 0) {
    return `const __handleTouchStart = (_entity, _event) => {};`;
  }

  return `const __handleTouchStart = (entity, __event) => { __touchHandlers[entity]?.(__event); };`;
}
