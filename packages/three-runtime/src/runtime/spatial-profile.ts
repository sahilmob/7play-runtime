import type {
  ResolvedSpatialProfile,
  ThreeRuntimeOptions,
  ThreeRuntimeSpaceProfile,
} from "./types";

const DEFAULT_WORLD3D_PROFILE: ResolvedSpatialProfile = {
  name: "world3d",
  projection: "perspective",
  cameraOffset: [0, 1.5, 8],
  cameraUp: [0, 1, 0],
  planeXAxis: "x",
  planeYAxis: "z",
  depthAxis: "y",
  rotationAxis: "y",
  worldSpriteAlign: "ground",
  worldSpriteEuler: [-Math.PI / 2, 0, 0],
};

const BOARD2D_PROFILE: ResolvedSpatialProfile = {
  name: "board2d",
  projection: "orthographic",
  cameraOffset: [0, 0, 16],
  cameraUp: [0, 1, 0],
  orthographicHeight: 18,
  planeXAxis: "x",
  planeYAxis: "y",
  depthAxis: "z",
  rotationAxis: "z",
  worldSpriteAlign: "vertical",
  worldSpriteEuler: [0, 0, 0],
};

const SIDE2D_PROFILE: ResolvedSpatialProfile = {
  name: "side2d",
  projection: "orthographic",
  cameraOffset: [0, 0, 8.5],
  cameraUp: [0, 1, 0],
  orthographicHeight: 12,
  planeXAxis: "x",
  planeYAxis: "y",
  depthAxis: "z",
  rotationAxis: "z",
  worldSpriteAlign: "vertical",
  worldSpriteEuler: [0, 0, 0],
};

const SPACE_PROFILES: Record<ThreeRuntimeSpaceProfile, ResolvedSpatialProfile> = {
  board2d: BOARD2D_PROFILE,
  side2d: SIDE2D_PROFILE,
  world3d: DEFAULT_WORLD3D_PROFILE,
};

export function resolveSpatialProfile(options: ThreeRuntimeOptions = {}): ResolvedSpatialProfile {
  return SPACE_PROFILES[options.space ?? "world3d"];
}
