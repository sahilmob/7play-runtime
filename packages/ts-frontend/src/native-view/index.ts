import path from "node:path";

export { buildSyntheticDeclarativeModule } from "./serializer";
export {
  findBestSourceMapping,
  findBestSyntheticMapping,
  mapSourceOffsetToSyntheticOffset,
  remapSyntheticDiagnostic,
  remapSyntheticDiagnostics,
  remapSyntheticTextSpan,
} from "./mappings";
export type {
  BuildSyntheticDeclarativeModuleOptions,
  RemappedTextSpan,
  SyntheticDeclarativeModule,
  SyntheticRangeMapping,
} from "./types";

export const SYNTHETIC_DECLARATIVE_FILE_NAME = "__native-declarative-validation__.ts";

export const resolveSyntheticDeclarativeFilePath = (runtimeTypesPath: string) =>
  path.join(path.dirname(runtimeTypesPath), SYNTHETIC_DECLARATIVE_FILE_NAME);
