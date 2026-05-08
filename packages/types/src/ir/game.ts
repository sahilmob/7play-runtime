import type { Entity } from "@/ir/entities";
import type { NodeBase } from "@/ir/shared";

export type GameOptions = NodeBase<"GameOptions"> & {
  background?: string;
  backgroundAudio?: boolean;
};

export type SpriteAsset = NodeBase<"SpriteAsset"> & {
  id: string;
  name: string;
  src: string;
};

export type SoundAsset = NodeBase<"SoundAsset"> & {
  id: string;
  name: string;
  src: string;
};

export type BitmapFontAsset = NodeBase<"BitmapFontAsset"> & {
  id: string;
  name: string;
  src: string;
  gridW: number;
  gridH: number;
};

export type Game = NodeBase<"Game"> & {
  gameOptions?: GameOptions;
  root: Entity;
  sprites?: SpriteAsset[];
  sounds?: SoundAsset[];
  bitmapFonts?: BitmapFontAsset[];
};
