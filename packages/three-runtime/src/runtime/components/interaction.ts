import { createStoreComponent, createTagComponent } from "../component-store";

export const Draggable = createTagComponent();
export const DragFollowPointer = createTagComponent();
export const DragState = createStoreComponent({
  active: "ui8",
});
