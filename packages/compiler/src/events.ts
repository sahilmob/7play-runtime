import { buildSystemBlock } from "@/systems";
import { Bindings, Callbacks, Events, RootEntity } from "@/types";
import { getEventBindingKey } from "@7play/types/schema/binding-ref";
import { visitEntityTree } from "@7play/core/entity-tree";
import { getEventVarName } from "@/lib/helper";

export function buildEvents(events: Events, bindings: Bindings, parentBinding: string) {
  return events
    ?.map((e) => {
      const binding = bindings.get(getEventBindingKey(e.id));
      switch (e.type) {
        case "onKeyPress":
          return `const ${binding} = ${parentBinding}.onKeyPress(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onKeyDown":
          return `const ${binding} = ${parentBinding}.onKeyDown(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onKeyPressRepeat":
          return `const ${binding} = ${parentBinding}.onKeyPressRepeat(${JSON.stringify(e.key)}, () => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onTouchStart":
          return `const ${binding} = ${parentBinding}.onTouchStart(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onDraw":
          return `const ${binding} = ${parentBinding}.onDraw(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
        case "onUpdate":
          return `const ${binding} = ${parentBinding}.onUpdate(() => {
            ${buildCallbacks(e.callbacks as Callbacks, bindings, parentBinding)}
        })`;
      }
    })
    .join(";\n");
}

function buildCallbacks(callbacks: Callbacks, bindings: Bindings, parentBinding: string) {
  return buildSystemBlock(callbacks, bindings, parentBinding, new Map());
}

export const registerNestedEventBindings = (root: RootEntity, bindings: Bindings) => {
  visitEntityTree(root, (entity) => {
    for (const event of entity.events ?? []) {
      bindings.set(getEventBindingKey(event.id), getEventVarName(event.id));
    }
  });
};
