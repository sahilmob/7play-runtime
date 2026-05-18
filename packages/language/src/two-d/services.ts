import { inject, type Module } from "langium";
import {
  createDefaultModule,
  type LangiumServices,
  type LangiumSharedServices,
  type PartialLangiumServices,
} from "langium/lsp";
import { SevenPlay2DGeneratedModule } from "@/generated/module";
import { SevenPlayScopeProvider } from "@/two-d/scope-provider";
import { EntityValidator } from "@/two-d/validation/entity-validator";
import { ProgramValidator } from "@/two-d/validation/program-validator";

export type SevenPlay2DAddedServices = {
  validation: {
    ProgramValidator: ProgramValidator;
    EntityValidator: EntityValidator;
  };
};

export type SevenPlay2DServices = LangiumServices & SevenPlay2DAddedServices;

export const SevenPlay2DModule: Module<
  SevenPlay2DServices,
  PartialLangiumServices & SevenPlay2DAddedServices
> = {
  LanguageMetaData: () => ({
    languageId: "seven-play-2d",
    fileExtensions: [".sp2"],
    caseInsensitive: false,
    mode: "production" as const,
  }),
  parser: {
    ParserConfig: () => ({
      skipValidations: true,
    }),
  },
  references: {
    ScopeProvider: (services) => new SevenPlayScopeProvider(services),
  },
  validation: {
    ProgramValidator: () => new ProgramValidator(),
    EntityValidator: () => new EntityValidator(),
  },
};

export function createSevenPlay2DServices(shared: LangiumSharedServices): SevenPlay2DServices {
  return inject(createDefaultModule({ shared }), SevenPlay2DGeneratedModule, SevenPlay2DModule);
}
