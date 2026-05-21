export {
  collectSevenPlayDiagnostics,
  buildSevenPlaySyntheticView,
  collectSevenPlayNativeTypeDiagnostics,
  DEFAULT_SEVEN_PLAY_FILE_NAME,
  getSevenPlaySyntheticCompletionsAtPosition,
  getSevenPlaySyntheticQuickInfoAtPosition,
} from "./service";
export type { SevenPlayLanguageServiceOptions, SevenPlaySyntheticView } from "./service";
export { init } from "./plugin";
export type { SevenPlayPluginConfig } from "./plugin";
