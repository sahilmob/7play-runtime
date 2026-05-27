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
import { resolveSiblingVirtualFilePath } from "@/lib/path-utils";

export const SYNTHETIC_DECLARATIVE_FILE_NAME = "__native-declarative-validation__.ts";

export const resolveSyntheticDeclarativeFilePath = (runtimeTypesPath: string) =>
  resolveSiblingVirtualFilePath(runtimeTypesPath, SYNTHETIC_DECLARATIVE_FILE_NAME);
