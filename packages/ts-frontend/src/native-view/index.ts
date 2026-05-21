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
  resolveSiblingVirtualFilePath(runtimeTypesPath, SYNTHETIC_DECLARATIVE_FILE_NAME);

function resolveSiblingVirtualFilePath(filePath: string, siblingFileName: string): string {
  const unixIndex = filePath.lastIndexOf("/");
  const windowsIndex = filePath.lastIndexOf("\\");
  const separatorIndex = Math.max(unixIndex, windowsIndex);

  if (separatorIndex === -1) {
    return siblingFileName;
  }

  return `${filePath.slice(0, separatorIndex + 1)}${siblingFileName}`;
}
