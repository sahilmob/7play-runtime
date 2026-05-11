import type { ValidationAcceptor } from "langium";
import { isProgram3D, type Program } from "@/generated/ast";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export class ProgramValidator {
  validate(program: Program, accept: ValidationAcceptor): void {
    if (!isProgram3D(program)) {
      return;
    }

    forEachDuplicateBy(
      program.models?.items ?? [],
      (model) => model.name,
      (model, value) => {
        reportDuplicateProperty(accept, "error", model, "name", "model name", value);
      },
    );

    forEachDuplicateBy(
      program.models?.items ?? [],
      (model) => model.src,
      (model, value) => {
        reportDuplicateProperty(accept, "warning", model, "src", "model src", value);
      },
    );

    forEachDuplicateBy(
      program.sounds?.items ?? [],
      (sound) => sound.name,
      (sound, value) => {
        reportDuplicateProperty(accept, "error", sound, "name", "sound name", value);
      },
    );

    forEachDuplicateBy(
      program.sounds?.items ?? [],
      (sound) => sound.src,
      (sound, value) => {
        reportDuplicateProperty(accept, "warning", sound, "src", "sound src", value);
      },
    );
  }
}
