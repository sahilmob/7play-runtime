import type { ValidationAcceptor } from "langium";
import type { Program } from "@/generated/ast";
import { forEachDuplicateBy, reportDuplicateProperty } from "@/validation/validation-utils";

export class ProgramValidator {
  validate(program: Program, accept: ValidationAcceptor): void {
    forEachDuplicateBy(
      program?.sprites?.items ?? [],
      (sprite) => sprite.name,
      (sprite, value) => {
        reportDuplicateProperty(accept, "error", sprite, "name", "sprite name", value);
      },
    );

    forEachDuplicateBy(
      program.sprites?.items ?? [],
      (sprite) => sprite.src,
      (sprite, value) => {
        reportDuplicateProperty(accept, "warning", sprite, "src", "sprite src", value);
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
