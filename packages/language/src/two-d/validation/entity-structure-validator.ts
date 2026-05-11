import type { ValidationAcceptor } from "langium";
import { isSoundControllerSystem, type Entity } from "@/generated/ast";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export function validateEntityStructure(entity: Entity, accept: ValidationAcceptor): void {
  for (const child of entity.children) {
    if (child.name === "root") {
      accept("error", "'root' is reserved for the implicit program root entity.", {
        node: child,
        property: "name",
      });
    }
  }

  forEachDuplicateBy(
    entity.children,
    (child) => child.name,
    (child, value) => {
      reportDuplicateProperty(accept, "error", child, "name", "child name", value);
    },
  );

  forEachDuplicateBy(
    entity.events,
    (event) => event.name,
    (event, value) => {
      reportDuplicateProperty(accept, "error", event, "name", "event name", value);
    },
  );

  forEachDuplicateBy(
    entity.systems.filter(isSoundControllerSystem),
    (system) => system.name,
    (system, value) => {
      reportDuplicateProperty(accept, "error", system, "name", "sound controller name", value);
    },
  );
}
