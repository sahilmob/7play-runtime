import type { ReferenceInfo } from "langium";
import { DefaultScopeProvider } from "langium";
import { isModelComponent, isProgram3D } from "@/generated/ast";
import { findProgram } from "@/services/find-program";
import type { SevenPlay3DServices } from "@/three-d/services";

export class SevenPlay3DScopeProvider extends DefaultScopeProvider {
  constructor(services: SevenPlay3DServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo) {
    const baseScope = super.getScope(context);
    const program = findProgram(context.container, isProgram3D);
    if (!program) {
      return baseScope;
    }

    if (context.property === "model" && isModelComponent(context.container)) {
      return this.createScopeForNodes(program.models?.items ?? [], baseScope);
    }

    if (context.property === "sound") {
      return this.createScopeForNodes(program.sounds?.items ?? [], baseScope);
    }

    return baseScope;
  }
}
