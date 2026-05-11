import type { ValidationAcceptor } from "langium";
import {
  isOutlineColorOption,
  isOutlineComponent,
  isOutlineOpacityOption,
  type Component,
  type OutlineOption,
} from "@/generated/ast";
import { forEachDuplicateBy, reportDuplicateNode } from "@/validation/validation-utils";
export { validateSoundOptionDuplicates } from "@/validation/sound-options-validator";

export function validateComponentOptionDuplicates(
  components: readonly Component[],
  accept: ValidationAcceptor,
): void {
  for (const component of components) {
    if (!isOutlineComponent(component)) {
      continue;
    }

    forEachDuplicateBy(
      component.options ?? [],
      (option) => getOutlineOptionKind(option),
      (option, value) => {
        reportDuplicateNode(accept, "error", option, "outline option", value);
      },
    );
  }
}

function getOutlineOptionKind(option: OutlineOption): string | undefined {
  if (isOutlineColorOption(option)) {
    return "color";
  }
  if (isOutlineOpacityOption(option)) {
    return "opacity";
  }
}
