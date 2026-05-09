import type { ValidationAcceptor } from "langium";
import type { Entity } from "../generated/ast.js";
import { forEachDuplicateBy, reportDuplicateProperty } from "./validation-utils.js";

export class EntityValidator {
  validate(entity: Entity, accept: ValidationAcceptor): void {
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
  }
}
