import { inject, type Module } from "langium";
import {
  createDefaultModule,
  type LangiumServices,
  type LangiumSharedServices,
  type PartialLangiumServices,
} from "langium/lsp";
import { SevenPlay3DGeneratedModule } from "@/generated/module";
import { SevenPlay3DScopeProvider } from "@/three-d/scope-provider";
import { EntityValidator } from "@/three-d/validation/entity-validator";
import { ProgramValidator } from "@/three-d/validation/program-validator";

export type SevenPlay3DAddedServices = {
  validation: {
    ProgramValidator: ProgramValidator;
    EntityValidator: EntityValidator;
  };
};

export type SevenPlay3DServices = LangiumServices & SevenPlay3DAddedServices;

export const SevenPlay3DModule: Module<
  SevenPlay3DServices,
  PartialLangiumServices & SevenPlay3DAddedServices
> = {
  LanguageMetaData: () => ({
    languageId: "seven-play-3d",
    fileExtensions: [".sp3"],
    caseInsensitive: false,
    mode: "production" as const,
  }),
  parser: {
    ParserConfig: () => ({
      skipValidations: true,
    }),
  },
  references: {
    ScopeProvider: (services) => new SevenPlay3DScopeProvider(services),
  },
  validation: {
    ProgramValidator: () => new ProgramValidator(),
    EntityValidator: () => new EntityValidator(),
  },
};

export function createSevenPlay3DServices(shared: LangiumSharedServices): SevenPlay3DServices {
  return inject(createDefaultModule({ shared }), SevenPlay3DGeneratedModule, SevenPlay3DModule);
}
