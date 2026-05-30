const whiteoutCampBundlePositions = [
  { x: 0.86, y: 0.26, z: 0.56, rotate: 18, scale: 0.42 },
  { x: 0.94, y: 0.37, z: 0.61, rotate: 25, scale: 0.398 },
  { x: 1.02, y: 0.48, z: 0.66, rotate: 32, scale: 0.376 },
  { x: 1.1, y: 0.59, z: 0.71, rotate: 39, scale: 0.354 },
  { x: 1.18, y: 0.7, z: 0.76, rotate: 46, scale: 0.332 },
  { x: 1.26, y: 0.81, z: 0.81, rotate: 53, scale: 0.31 },
] as const;

const pixelFlowPropDefs = [
  {
    name: "redProp",
    goal: 0,
    tint: "#ea6658",
    stock: 20,
    rackTint: "#5d3036",
    home: { x: -2.8, y: -5.2 },
  },
  {
    name: "greenProp",
    goal: 1,
    tint: "#42b86c",
    stock: 20,
    rackTint: "#284f37",
    home: { x: 2.8, y: -5.2 },
  },
  {
    name: "blueProp",
    goal: 2,
    tint: "#5f84f2",
    stock: 20,
    rackTint: "#283f63",
    home: { x: -2.8, y: -6.5 },
  },
  {
    name: "yellowProp",
    goal: 3,
    tint: "#f1c94c",
    stock: 20,
    rackTint: "#6c5622",
    home: { x: 2.8, y: -6.5 },
  },
] as const;

const pixelFlowGrid = [
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2],
  [2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1],
  [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0],
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2],
  [2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1],
  [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0],
] as const;

const pixelFlowParkedPlateStops = [
  { x: -4.15, y: -5.9 },
  { x: -4.15, y: -4.95 },
  { x: -4.15, y: -4.0 },
] as const;

const pixelFlowBoardOrigin = { x: -2.09, y: 1.98 };
const pixelFlowBoardStep = { x: 0.38, y: -0.38 };
const pixelFlowDropZone = { x: 0, y: -3.4 };
const pixelFlowBoardCenter = { x: 0, y: 0.6 };
const pixelFlowBoardSize = { x: 7.2, y: 5.4 };
const pixelFlowConveyorTopY = 3.2;
const pixelFlowConveyorBottomY = -1.6;
const pixelFlowConveyorRailX = 3.8;
const pixelFlowConveyorRailWidth = 0.78;
const pixelFlowConveyorRailCenterY = (pixelFlowConveyorTopY + pixelFlowConveyorBottomY) / 2;
const pixelFlowConveyorSpeed = 1.72;

// Belt art is authored on a 256px tile grid, so keep visual tuning in pixel units.
const pixelFlowBeltArtTilePx = 256;
const pixelFlowBeltEdgeTrimPx = 10;
const pixelFlowBeltSideInsetPx = 20;
const pixelFlowTopCornerYOffsetPx = 3;
const pixelFlowTopRightCornerXOffsetPx = 0;
const pixelFlowTopLeftCornerXOffsetPx = -1;
const pixelFlowTopLeftCornerYOffsetPx = -2;
const pixelFlowBeltPxToWorld = pixelFlowConveyorRailWidth / pixelFlowBeltArtTilePx;

const pixelFlowRightBeltTileCount = 6;
const pixelFlowRightBeltTileHeight = pixelFlowConveyorRailWidth;
const pixelFlowVerticalBeltEdgeOffset = pixelFlowBeltPxToWorld * pixelFlowBeltEdgeTrimPx;
const pixelFlowSideVisualInset = pixelFlowBeltPxToWorld * pixelFlowBeltSideInsetPx;
const pixelFlowRightBeltStackHeight = pixelFlowRightBeltTileHeight * pixelFlowRightBeltTileCount;
const pixelFlowRightBeltYOffset = -0.24;
const pixelFlowRightBeltStartY =
  pixelFlowConveyorRailCenterY -
  pixelFlowRightBeltStackHeight / 2 +
  pixelFlowRightBeltTileHeight / 2 +
  pixelFlowRightBeltYOffset;
const pixelFlowLeftBeltTileCount = pixelFlowRightBeltTileCount;
const pixelFlowLeftBeltTileHeight = pixelFlowConveyorRailWidth;
const pixelFlowLeftBeltStackHeight = pixelFlowLeftBeltTileHeight * pixelFlowLeftBeltTileCount;
const pixelFlowLeftBeltYOffset = -0.24;
const pixelFlowLeftBeltStartY =
  pixelFlowConveyorRailCenterY -
  pixelFlowLeftBeltStackHeight / 2 +
  pixelFlowLeftBeltTileHeight / 2 +
  pixelFlowLeftBeltYOffset;
const pixelFlowTopBeltTileCount = 9;
const pixelFlowTopBeltTileWidth = pixelFlowConveyorRailWidth;
const pixelFlowTopBeltStackWidth = pixelFlowTopBeltTileWidth * pixelFlowTopBeltTileCount;
const pixelFlowTopBeltCornerOverlap = pixelFlowBeltPxToWorld * pixelFlowBeltEdgeTrimPx;
const pixelFlowTopBeltYOffset = -pixelFlowBeltPxToWorld * pixelFlowBeltEdgeTrimPx;
const pixelFlowTopCornerInset = pixelFlowBeltPxToWorld * pixelFlowBeltEdgeTrimPx;
const pixelFlowTopCornerYOffset = pixelFlowBeltPxToWorld * pixelFlowTopCornerYOffsetPx;
const pixelFlowTopRightCornerXOffset = pixelFlowBeltPxToWorld * pixelFlowTopRightCornerXOffsetPx;
const pixelFlowTopLeftCornerXOffset = pixelFlowBeltPxToWorld * pixelFlowTopLeftCornerXOffsetPx;
const pixelFlowTopLeftCornerYOffset = pixelFlowBeltPxToWorld * pixelFlowTopLeftCornerYOffsetPx;
const pixelFlowRightBeltPathX =
  pixelFlowConveyorRailX - pixelFlowVerticalBeltEdgeOffset - pixelFlowSideVisualInset;
const pixelFlowLeftBeltPathX = -pixelFlowRightBeltPathX;
const pixelFlowTopBeltRunLeftX =
  -pixelFlowConveyorRailX + pixelFlowConveyorRailWidth - pixelFlowTopBeltCornerOverlap;
const pixelFlowTopBeltRunRightX =
  pixelFlowConveyorRailX - pixelFlowConveyorRailWidth + pixelFlowTopBeltCornerOverlap;
const pixelFlowTopBeltRunCenterX = (pixelFlowTopBeltRunLeftX + pixelFlowTopBeltRunRightX) / 2;
const pixelFlowTopBeltStartX =
  pixelFlowTopBeltRunCenterX - pixelFlowTopBeltStackWidth / 2 + pixelFlowTopBeltTileWidth / 2;
const pixelFlowRightRailSegment = {
  start: { x: pixelFlowRightBeltPathX, y: pixelFlowConveyorBottomY },
  end: { x: pixelFlowRightBeltPathX, y: pixelFlowConveyorTopY + pixelFlowTopBeltYOffset },
  durationMs:
    (Math.hypot(0, pixelFlowConveyorTopY - pixelFlowConveyorBottomY) / pixelFlowConveyorSpeed) *
    1000,
} as const;
const pixelFlowTopRailSegment = {
  start: { x: pixelFlowRightBeltPathX, y: pixelFlowConveyorTopY + pixelFlowTopBeltYOffset },
  end: { x: pixelFlowLeftBeltPathX, y: pixelFlowConveyorTopY + pixelFlowTopBeltYOffset },
  durationMs:
    (Math.hypot(pixelFlowRightBeltPathX - pixelFlowLeftBeltPathX, 0) / pixelFlowConveyorSpeed) *
    1000,
} as const;
const pixelFlowLeftRailSegment = {
  start: { x: pixelFlowLeftBeltPathX, y: pixelFlowConveyorTopY + pixelFlowTopBeltYOffset },
  end: { x: pixelFlowLeftBeltPathX, y: pixelFlowConveyorBottomY },
  durationMs:
    (Math.hypot(0, pixelFlowConveyorTopY - pixelFlowConveyorBottomY) / pixelFlowConveyorSpeed) *
    1000,
} as const;
const pixelFlowBoardRows = pixelFlowGrid.length;
const pixelFlowBoardCols = pixelFlowGrid[0].length;
function pixelFlowVec2(x: number, y: number) {
  return `vec2(${x}, ${y})`;
}

function pixelFlowVec3(x: number, y: number, z = 0.18) {
  return `vec3(${x}, ${y}, ${z})`;
}

function pixelFlowColorTint(goal: number) {
  return pixelFlowPropDefs[goal]!.tint;
}

function buildPixelFlowSegmentSequence(z: number, onComplete: string, trackSegmentState = false) {
  return `const beltSegments = [
            {
              index: 0,
              start: ${pixelFlowVec3(pixelFlowRightRailSegment.start.x, pixelFlowRightRailSegment.start.y, z)},
              end: ${pixelFlowVec3(pixelFlowRightRailSegment.end.x, pixelFlowRightRailSegment.end.y, z)},
              durationMs: ${Math.round(pixelFlowRightRailSegment.durationMs)},
              direction: vec2(-1, 0),
            },
            {
              index: 1,
              start: ${pixelFlowVec3(pixelFlowTopRailSegment.start.x, pixelFlowTopRailSegment.start.y, z)},
              end: ${pixelFlowVec3(pixelFlowTopRailSegment.end.x, pixelFlowTopRailSegment.end.y, z)},
              durationMs: ${Math.round(pixelFlowTopRailSegment.durationMs)},
              direction: vec2(0, -1),
            },
            {
              index: 2,
              start: ${pixelFlowVec3(pixelFlowLeftRailSegment.start.x, pixelFlowLeftRailSegment.start.y, z)},
              end: ${pixelFlowVec3(pixelFlowLeftRailSegment.end.x, pixelFlowLeftRailSegment.end.y, z)},
              durationMs: ${Math.round(pixelFlowLeftRailSegment.durationMs)},
              direction: vec2(1, 0),
            },
          ];
          const movement = from(beltSegments)
            .pipe(
              concatMap((segment) =>
                tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                  map((t) => ({
                    segmentIndex: segment.index,
                    position: lerpVec3(segment.start, segment.end, t),
                    direction: segment.direction,
                    done: t >= 1,
                  })),
                ),
              ),
              shareLatest(),
            );
          movement.subscribe((step) => {
              ${trackSegmentState ? `self.state.beltSegment = step.segmentIndex;` : ""}
              moveTo(step.position);
              if (step.done && step.segmentIndex === 2) {
                ${onComplete}
              }
            });`;
}

function buildPixelFlowAttackObserver() {
  const shotClaimChannel = "projectile-impact";
  return `combineLatest(frame(), movement)
              .pipe(
                map((parts) => parts[1]),
                filter(
                  (step) =>
                    self.state.propId >= 0 &&
                    world.props[self.state.propId].state.stock > 0,
                ),
                map((step) => ({
                  step,
                  hit:
                  raycast({
                    origin: step.position,
                    direction: step.direction,
                    filters: {
                      excludeClaimedIn: "${shotClaimChannel}",
                    },
                  })[0],
                })),
                filter(
                  (candidate) =>
                    !!candidate.hit &&
                    candidate.hit.itemIndex >= 0 &&
                    world.cells[candidate.hit.itemIndex].components.cellData.goal === world.props[self.state.propId].components.propData.goal,
                ),
              )
              .subscribe((candidate) => {
                const hit = candidate.hit;
                if (!claimEntity(world.cells[hit.itemIndex], "${shotClaimChannel}")) {
                  return;
                }
                spawn(prefabs.shotTracer, {
                  state: {
                    startX: candidate.step.position.x,
                    startY: candidate.step.position.y,
                    startZ: 0.2,
                    endX: hit.point.x,
                    endY: hit.point.y,
                    endZ: hit.point.z,
                    targetItemIndex: hit.itemIndex,
                    destroyerPropId: self.state.propId,
                  },
                  pos: {
                    pos: candidate.step.position,
                  },
                });
              });`;
}

function buildWhiteoutSurvivalTemplate() {
  const campBundleRender = whiteoutCampBundlePositions
    .map(
      (bundle, index) => `if (self.state.progress > ${index}) {
          render(woodBundle, {
            pos: { pos: vec3(${bundle.x}, ${bundle.y}, ${bundle.z}) },
            rotate: { rotation: vec3(0, ${bundle.rotate}, 0) },
            scale: { scalar: ${bundle.scale} },
          });
        }`,
    )
    .join("\n        ");

  return `
const models = {
  worker: "./whiteout-worker.gltf",
  workerClips: "./whiteout-worker-clips.glb",
  tree: "./whiteout-tree.gltf",
  treeStump: "./whiteout-tree-stump.gltf",
  camp: "./whiteout-camp.gltf",
  lumber: "./whiteout-lumber.gltf",
};

const prefabs = {
  woodBundle: {
    components: {
      model: { model: lumber },
      rotate: { rotation: vec3(0, 24, 0) },
      scale: { scalar: 0.3 },
    },
  },
  bareStump: {
    components: {
      model: { model: treeStump },
      rotate: { rotation: vec3(0, 14, 0) },
      scale: { scalar: 0.5 },
    },
  },
  treeNode: {
    state: {
      stock: 1,
      regrowDelay: 3.5,
    },
    fsm: {
      initial: "grown",
      states: {
        grown: {
          DEPLETE: "depleted",
        },
        depleted: {
          REGROW: "grown",
        },
      },
      onEnter: {
        depleted(self, world) {
          timer(self.state.regrowDelay * 1000).subscribe((_elapsed) => {
            self.state.stock = 1;
            sendState(self, "REGROW");
          });
        },
      },
    },
    components: {
      model: { model: tree },
      pos: { pos: vec3(0, 0.1, 0) },
      scale: { scalar: 0.52 },
      visible: { visible: !matchesState(self, "depleted") },
    },
    onUpdate: {
      updateTree(self, world) {
        if (self.state.stock <= 0 && !matchesState(self, "depleted")) {
          sendState(self, "DEPLETE");
        }

        if (matchesState(self, "depleted")) {
          render(bareStump, {
            pos: { pos: vec3(0, 0.1, 0) },
          });
        }

        const overlappingWorkers = overlap(world.worker);
        if (
          overlappingWorkers.length > 0 &&
          world.worker.state.carried < world.worker.state.capacity &&
          self.state.stock > 0
        ) {
          self.state.stock = 0;
          sendState(world.worker, "PICK_WOOD", { carriedDelta: 1 });
        }
      },
    },
  },
};

const config = {
  background: "#d7e6f1",
  space: "world3d",
  camera: {
    target: "worker",
    minX: -7,
    maxX: 7,
    minZ: -7,
    maxZ: 7,
  },
};

const root = {
  children: {
    campBase: {
      state: {
        progress: 0,
        goal: 10,
        complete: false,
      },
      components: {
        droppable: {},
        model: { model: camp },
        pos: { pos: vec3(0, 0, 0) },
        rotate: { rotation: vec3(0, 42, 0) },
        scale: { vec3: vec3(0.64, 0.64, 0.64) },
      },
      onUpdate: {
        updateCamp(self, world) {
          if (!self.state.complete && self.state.progress >= self.state.goal) {
            self.state.complete = true;
          }

          if (self.state.progress >= 3) {
            sendState(world.worker, "SET_CAPACITY", { capacityTarget: 3 });
          }

          if (self.state.progress >= 7) {
            sendState(world.worker, "SET_CAPACITY", { capacityTarget: 4 });
          }

          const overlappingWorkers = overlap(world.worker);
          if (
            overlappingWorkers.length > 0 &&
            world.worker.state.carried > 0 &&
            self.state.progress < self.state.goal
          ) {
            self.state.progress = self.state.progress + 1;
            sendState(world.worker, "DEPOSIT_WOOD", { carriedDelta: -1 });
          }

        ${campBundleRender}
        },
      },
    },
    grove: {
      onUpdate: {
        renderForest(self, world) {
          for (const pos of ringPositions(vec3(0, 0, 0), 4.6, 9, 20)) {
            render(treeNode, {
              pos: { pos },
            });
          }

          for (const pos of ringPositions(vec3(0, 0, 0), 7.4, 12, 6)) {
            render(treeNode, {
              pos: { pos },
            });
          }
        },
      },
    },
    worker: {
      state: {
        animation: "Idle_Loop",
        dragging: false,
        carried: 0,
        capacity: 2,
      },
      fsm: {
        initial: "active",
        states: {
          active: {
            PICK_WOOD: "active",
            DEPOSIT_WOOD: "active",
            SET_CAPACITY: "active",
          },
        },
        context: {
          carriedDelta: 0,
          capacityTarget: 2,
        },
        onUpdate: {
          active(self, world) {
            if (self.fsm.context.capacityTarget > self.state.capacity) {
              self.state.capacity = self.fsm.context.capacityTarget;
            }

            if (self.fsm.context.carriedDelta !== 0) {
              const nextCarried = self.state.carried + self.fsm.context.carriedDelta;
              self.state.carried = nextCarried < 0
                ? 0
                : nextCarried > self.state.capacity
                  ? self.state.capacity
                  : nextCarried;
              self.fsm.context.carriedDelta = 0;
            }
          },
        },
      },
      components: {
        joystick: { speed: 3.8, moving: self.state.dragging },
        model: { model: worker },
        animate: { clip: self.state.animation, source: workerClips, fade: 0.18 },
        pos: { pos: vec3(0.42, 0, 1.18) },
        rotate: { rotation: vec3(0, 180, 0) },
        scale: { vec3: vec3(0.72, 0.72, 0.72) },
      },
      onUpdate: {
        updateWorker(self, world) {
          self.state.animation = self.state.dragging ? "Jog_Fwd_Loop" : "Idle_Loop";

          if (self.state.carried >= 1) {
            render(woodBundle, {
              pos: { pos: vec3(0.26, 1.02, -0.12) },
              rotate: { rotation: vec3(0, 90, 18) },
              scale: { scalar: 0.46 },
            });
          }

          if (self.state.carried >= 2) {
            render(woodBundle, {
              pos: { pos: vec3(0.21, 1.18, -0.24) },
              rotate: { rotation: vec3(0, 104, 18) },
              scale: { scalar: 0.43 },
            });
          }

          if (self.state.carried >= 3) {
            render(woodBundle, {
              pos: { pos: vec3(0.16, 1.34, -0.36) },
              rotate: { rotation: vec3(0, 118, 18) },
              scale: { scalar: 0.4 },
            });
          }

          if (self.state.carried >= 4) {
            render(woodBundle, {
              pos: { pos: vec3(0.11, 1.5, -0.48) },
              rotate: { rotation: vec3(0, 132, 18) },
              scale: { scalar: 0.37 },
            });
          }
        },
      },
    },
  },
};
`.trim();
}

function buildPixelFlowTemplate() {
  return `
const sprites = {
  beltStrip: "./pixelflow/belt/belt-strip.png",
  beltStripVertical: "./pixelflow/belt/belt-strip-vertical.png",
  beltTile: "./pixelflow/belt/belt-tile.png",
  propSquare: "./pixelflow/props/prop-square.png",
  propSquareInset: "./pixelflow/props/prop-square-inset.png",
  propSquareRed: "./pixelflow/props/prop-square-red.png",
  propSquareGreen: "./pixelflow/props/prop-square-green.png",
  propSquareBlue: "./pixelflow/props/prop-square-blue.png",
  propSquareYellow: "./pixelflow/props/prop-square-yellow.png",
  pixelRed: "./pixelflow/pixels/pixel-red.png",
  pixelYellow: "./pixelflow/pixels/pixel-yellow.png",
  pixelGreen: "./pixelflow/pixels/pixel-green.png",
  pixelBlue: "./pixelflow/pixels/pixel-blue.png",
};

const sounds = {
  collect: "./collect.mp3",
};

const prefabs = {
  conveyorStrip: {
    components: {
      sprite: { source: beltStrip },
    },
  },
  conveyorPlate: {
    components: {
      sprite: { source: propSquareInset },
      scale: { vec3: vec3(0.58, 1, 0.58) },
      tint: { color: "#71778f" },
    },
  },
  shotTracer: {
    state: {
      startX: 0,
      startY: 0,
      startZ: 0,
      endX: 0,
      endY: 0,
      endZ: 0,
      targetItemIndex: -1,
      destroyerPropId: -1,
    },
    components: {
      pos: { pos: vec3(0, 0, 0) },
      sprite: { source: propSquare },
      scale: { scalar: 0.12 },
      tint: { color: "#f6f8ff" },
    },
    onStart: {
      fly(self, world) {
        const tracerStart = vec3(self.state.startX, self.state.startY, self.state.startZ);
        const tracerEnd = vec3(self.state.endX, self.state.endY, self.state.endZ);
        tween({ duration: 75, ease: "linear" }).subscribe((t) => {
          moveTo(lerpVec3(tracerStart, tracerEnd, t));
          if (t >= 1) {
            playSoundOnce("collect", { volume: 0.35 });
            destroy(world.cells[self.state.targetItemIndex], {
              destroyerId: world.props[self.state.destroyerPropId],
            });
            destroy(self);
          }
        });
      },
    },
  },
  beltPlate: {
    state: {
      propId: -1,
      moving: false,
      beltSegment: -1,
    },
    components: {
      beltPlateData: {
        plateIndex: -1,
        parkedX: 0,
        parkedY: 0,
      },
      pos: { pos: vec3(0, 0, 0.2) },
      sprite: { source: propSquareInset },
      scale: { vec3: vec3(0.58, 1, 0.58) },
      tint: { color: "#71778f" },
    },
    fsm: {
      initial: "parked",
      states: {
        parked: {
          LOAD: "running",
        },
        running: {
          COMPLETE: "parked",
          DEPLETE: "parked",
        },
      },
      context: {
        nextPropId: -1,
      },
      onEnter: {
        parked(self, world) {
          self.state.propId = -1;
          self.state.moving = false;
          self.state.beltSegment = -1;
        },
        running(self, world) {
          self.state.propId = self.fsm.context.nextPropId;
          self.fsm.context.nextPropId = -1;
          self.state.moving = true;
          ${buildPixelFlowSegmentSequence(0.2, `transition("COMPLETE");`, true)}
          ${buildPixelFlowAttackObserver()}
        },
      },
      onUpdate: {
        parked(self, world) {
          rotateTo(0);
          moveTo(vec3(self.components.beltPlateData.parkedX, self.components.beltPlateData.parkedY, 0.2));
        },
        running(self, world) {
          if (world.props[self.state.propId].state.stock <= 0) {
            transition("DEPLETE");
          }
        },
      },
    },
  },
  rackPad: {
    components: {
      rackPadData: {
        tint: "#ffffff",
      },
      pos: { pos: vec3(0, 0, 0.18) },
      sprite: { source: propSquareInset },
      scale: { vec3: vec3(1.04, 1, 1.04) },
      tint: { color: self.components.rackPadData.tint },
    },
  },
  rightBeltTile: {
    components: {
      pos: { pos: vec3(0, 0, 0.16) },
      sprite: {
        sources: [
          "./pixelflow/belt/vertical_to_up_01.svg",
          "./pixelflow/belt/vertical_to_up_02.svg",
          "./pixelflow/belt/vertical_to_up_03.svg",
          "./pixelflow/belt/vertical_to_up_04.svg",
        ],
        fps: 10,
      },
      scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowRightBeltTileHeight}, 1) },
      rotate: { rotation: vec3(0, 0, 0) },
    },
  },
  leftBeltTile: {
    components: {
      pos: { pos: vec3(0, 0, 0.16) },
      sprite: {
        sources: [
          "./pixelflow/belt/vertical_to_down_01.svg",
          "./pixelflow/belt/vertical_to_down_02.svg",
          "./pixelflow/belt/vertical_to_down_03.svg",
          "./pixelflow/belt/vertical_to_down_04.svg",
        ],
        fps: 10,
      },
      scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowLeftBeltTileHeight}, 1) },
      rotate: { rotation: vec3(0, 0, 0) },
    },
  },
  topBeltTile: {
    components: {
      pos: { pos: vec3(0, 0, 0.16) },
      sprite: {
        sources: [
          "./pixelflow/belt/horizontal_to_left_01.svg",
          "./pixelflow/belt/horizontal_to_left_02.svg",
          "./pixelflow/belt/horizontal_to_left_03.svg",
          "./pixelflow/belt/horizontal_to_left_04.svg",
        ],
        fps: 10,
      },
      scale: { vec3: vec3(${pixelFlowTopBeltTileWidth}, ${pixelFlowConveyorRailWidth}, 1) },
      rotate: { rotation: vec3(0, 0, 0) },
    },
  },
  boardPixel: {
    components: {
      cellData: {
        goal: 0,
        tint: "#ffffff",
      },
      pos: { pos: vec3(0, 0, 0.24) },
      sprite: {
        source: self.components.cellData.goal === 0
          ? pixelRed
          : self.components.cellData.goal === 1
            ? pixelGreen
            : self.components.cellData.goal === 2
              ? pixelBlue
              : pixelYellow,
      },
      scale: { scalar: 0.26 },
      raycastable: {},
      tint: { color: "#ffffff" },
    },
  },
  prop: {
    state: {
      stock: 20,
      dragging: false,
      beltSegment: -1,
    },
    children: {
      counter: {
        components: {
          space: {
            screen: true,
            zIndex: 80,
          },
          pos: {
            pos: vec3(0, 12, 0),
          },
          size: {
            width: 72,
            height: 28,
          },
          anchor: {
            x: 0.5,
            y: 1,
          },
          text: {
            value: "20",
            color: "#ffffff",
            fontSize: 22,
            align: "center",
          },
          follow: {
            target: self.parent,
          },
        },
        onUpdate: {
          sync(self, world) {
            setText(self.parent.state.stock);
          },
        },
      },
    },
    components: {
      propData: {
        goal: 0,
        tint: "#ffffff",
        homeX: 0,
        homeY: 0,
      },
      pos: { pos: vec3(0, 0, 0.3) },
      draggable: {
        dragging: self.state.dragging,
        followPointer: true,
      },
      sprite: {
        source: self.components.propData.goal === 0
          ? propSquareRed
          : self.components.propData.goal === 1
            ? propSquareGreen
            : self.components.propData.goal === 2
              ? propSquareBlue
              : propSquareYellow,
      },
      scale: { scalar: 0.62 },
      tint: { color: "#ffffff" },
    },
    fsm: {
      initial: "atHome",
      states: {
        atHome: {
          START_DRAG: "dragging",
          DEPLETE: "depleted",
        },
        dragging: {
          DROP_TO_ZONE: "inDropZone",
          CANCEL_DRAG: "atHome",
          DEPLETE: "depleted",
        },
        inDropZone: {
          START_DRAG: "dragging",
          DISPATCH_TO_BELT: "onBelt",
          DEPLETE: "depleted",
        },
        onBelt: {
          RETURN_HOME: "atHome",
          DEPLETE: "depleted",
        },
        depleted: {},
      },
      context: {},
      onEnter: {
        onBelt(self, world) {
          ${buildPixelFlowSegmentSequence(0.34, `transition("RETURN_HOME");`)}
        },
        depleted(self, world) {
          destroy(self);
        },
      },
      onUpdate: {
        inDropZone(self, world) {
          self.state.beltSegment = -1;
          rotateTo(0);
          moveTo(${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.y, 0.58)});
        },
        atHome(self, world) {
          self.state.beltSegment = -1;
          rotateTo(0);
          moveTo(vec3(self.components.propData.homeX, self.components.propData.homeY, 0.3));
        },
      },
    },
    onStart: {
      attachDrag(self, world) {
        destroyed(world.cells)
          .pipe(
            filter(
              (event) =>
                event.destroyerId === self &&
                event.target.components.cellData.goal === self.components.propData.goal,
            ),
          )
          .subscribe((_event) => {
            self.state.stock = self.state.stock <= 0 ? 0 : self.state.stock - 1;
            if (self.state.stock <= 0 && !matchesState(self, "depleted")) {
              transition("DEPLETE");
            }
          });

        self.state.dragging.subscribe((dragging) => {
          if (dragging) {
            if (!matchesState(self, "depleted")) {
              if (matchesState(self, "inDropZone")) {
                sendState(world.dropZone, "CLEAR");
              }

              transition("START_DRAG");
            }
          } else {
            if (matchesState(self, "dragging")) {
              if (
                self.state.stock > 0 &&
                !matchesState(world.dropZone, "occupied") &&
                hitsPointer(world.dropZone)
              ) {
                sendState(world.dropZone, "OCCUPY", { nextPropId: self.components.propData.goal });
                transition("DROP_TO_ZONE");
              } else {
                transition("CANCEL_DRAG");
              }
            }
          }
        });
      },
    },
  },
};

const config = {
  background: "#0f1320",
  space: "board2d",
};

const root = {
  children: {
    game: {
      state: {
        score: 0,
        timeLeft: 45,
      },
      onStart: {
        trackScore(self, world) {
          queryChanges(world.cells)
            .pipe(filter((change) => change.removed.length > 0))
            .subscribe((change) => {
              self.state.score = self.state.score + change.removed.length;
            });
        },
      },
      fsm: {
        initial: "running",
        states: {
          running: {
            TIME_UP: "complete",
          },
          complete: {},
        },
        onEnter: {
          running(self, world) {
            interval(1000)
              .pipe(filter((_tick) => self.state.timeLeft > 0))
              .subscribe((_tick) => {
                self.state.timeLeft = self.state.timeLeft - 1;
                if (self.state.timeLeft <= 0) {
                  self.state.timeLeft = 0;
                  transition("TIME_UP");
                }
              });
          },
        },
      },
    },
    boardSurface: {
      components: {
        sprite: { source: propSquareInset },
        pos: { pos: ${pixelFlowVec3(pixelFlowBoardCenter.x, pixelFlowBoardCenter.y, 0.1)} },
        scale: { vec3: vec3(${pixelFlowBoardSize.x}, ${pixelFlowBoardSize.y}, 1) },
        tint: { color: "#181d2c" },
      },
    },
    cells: collection(prefabs.boardPixel, {
      from: map(
        gridPositions({
          origin: ${pixelFlowVec2(pixelFlowBoardOrigin.x, pixelFlowBoardOrigin.y)},
          cols: ${pixelFlowBoardCols},
          rows: ${pixelFlowBoardRows},
          step: ${pixelFlowVec2(pixelFlowBoardStep.x, pixelFlowBoardStep.y)},
        }),
        (cellPos, cellIndex) => {
          const cellCol = cellIndex % ${pixelFlowBoardCols};
          const cellRow = (cellIndex - cellCol) / ${pixelFlowBoardCols};
          const cellGoal = ((cellCol - cellRow) % 4 + 4) % 4;
          return {
            pos: vec3(cellPos.x, cellPos.y, 0.24),
            cellData: {
              goal: cellGoal,
              tint: cellGoal === 0
                ? "${pixelFlowColorTint(0)}"
                : cellGoal === 1
                  ? "${pixelFlowColorTint(1)}"
                  : cellGoal === 2
                    ? "${pixelFlowColorTint(2)}"
                    : "${pixelFlowColorTint(3)}",
            },
          };
        },
      ),
    }),
    rackPads: collection(prefabs.rackPad, {
      from: map(range(${pixelFlowPropDefs.length}), (_pad, padIndex) => {
        const padCol = padIndex % 2;
        const padRow = (padIndex - padCol) / 2;
        return {
          pos: vec3(padCol === 0 ? -2.8 : 2.8, padRow === 0 ? -5.2 : -6.5, 0.18),
          rackPadData: {
            tint: padIndex === 0
              ? "${pixelFlowPropDefs[0]!.rackTint}"
              : padIndex === 1
                ? "${pixelFlowPropDefs[1]!.rackTint}"
                : padIndex === 2
                  ? "${pixelFlowPropDefs[2]!.rackTint}"
                  : "${pixelFlowPropDefs[3]!.rackTint}",
          },
        };
      }),
    }),
    rackShelf: {
      components: {
        sprite: { source: propSquareInset },
        pos: { pos: vec3(0, -5.85, 0.12) },
        scale: { vec3: vec3(7.1, 3.15, 1) },
        tint: { color: "#1c2231" },
      },
    },
    leftBelt: collection(prefabs.leftBeltTile, {
      from: map(range(${pixelFlowLeftBeltTileCount}), (_tile, tileIndex) => ({
        pos: vec3(
          -${pixelFlowConveyorRailX - pixelFlowVerticalBeltEdgeOffset - pixelFlowSideVisualInset},
          ${pixelFlowLeftBeltStartY} + tileIndex * ${pixelFlowLeftBeltTileHeight},
          0.16,
        ),
      })),
    }),
    topBelt: collection(prefabs.topBeltTile, {
      from: map(range(${pixelFlowTopBeltTileCount}), (_tile, tileIndex) => ({
        pos: vec3(
          ${pixelFlowTopBeltStartX} + tileIndex * ${pixelFlowTopBeltTileWidth},
          ${pixelFlowConveyorTopY + pixelFlowTopBeltYOffset},
          0.16,
        ),
      })),
    }),
    rightBelt: collection(prefabs.rightBeltTile, {
      from: map(range(${pixelFlowRightBeltTileCount}), (_tile, tileIndex) => ({
        pos: vec3(
          ${pixelFlowConveyorRailX - pixelFlowVerticalBeltEdgeOffset - pixelFlowSideVisualInset},
          ${pixelFlowRightBeltStartY} + tileIndex * ${pixelFlowRightBeltTileHeight},
          0.16,
        ),
      })),
    }),
    leftBeltCorner: {
      components: {
        sprite: {
          sources: [
            "./pixelflow/belt/corner_inner_top_left_01.svg",
            "./pixelflow/belt/corner_inner_top_left_02.svg",
            "./pixelflow/belt/corner_inner_top_left_03.svg",
            "./pixelflow/belt/corner_inner_top_left_04.svg",
          ],
          fps: 10,
        },
        pos: {
          pos: vec3(
            -${
              pixelFlowConveyorRailX -
              pixelFlowTopCornerInset -
              pixelFlowSideVisualInset -
              pixelFlowTopLeftCornerXOffset
            },
            ${
              pixelFlowConveyorTopY -
              pixelFlowTopCornerInset +
              pixelFlowTopCornerYOffset +
              pixelFlowTopLeftCornerYOffset
            },
            0.18,
          ),
        },
        scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowConveyorRailWidth}, 1) },
        rotate: { rotation: vec3(0, 0, 0) },
      },
    },
    rightBeltCorner: {
      components: {
        sprite: {
          sources: [
            "./pixelflow/belt/corner_inner_bottom_right_01.svg",
            "./pixelflow/belt/corner_inner_bottom_right_02.svg",
            "./pixelflow/belt/corner_inner_bottom_right_03.svg",
            "./pixelflow/belt/corner_inner_bottom_right_04.svg",
          ],
          fps: 10,
        },
        pos: {
          pos: vec3(
            ${
              pixelFlowConveyorRailX -
              pixelFlowTopCornerInset -
              pixelFlowSideVisualInset +
              pixelFlowTopRightCornerXOffset
            },
            ${pixelFlowConveyorTopY - pixelFlowTopCornerInset + pixelFlowTopCornerYOffset},
            0.18,
          ),
        },
        scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowConveyorRailWidth}, 1) },
        rotate: { rotation: vec3(0, 0, 90) },
      },
    },
    dropZoneFrame: {
      components: {
        sprite: { source: propSquareInset },
        pos: { pos: ${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.y, 0.14)} },
        scale: { vec3: vec3(1.58, 1.58, 1) },
        tint: { color: "#252c3f" },
      },
    },
    dropZone: {
      state: {
        propId: -1,
      },
      fsm: {
        initial: "empty",
        states: {
          empty: {
            OCCUPY: "occupied",
          },
          occupied: {
            CLEAR: "empty",
          },
        },
        context: {
          nextPropId: -1,
        },
        onEnter: {
          empty(self, world) {
            self.state.propId = -1;
          },
          occupied(self, world) {
            self.state.propId = self.fsm.context.nextPropId;
            self.fsm.context.nextPropId = -1;
          },
        },
      },
      components: {
        droppable: {},
        sprite: { source: propSquareInset },
        pos: { pos: ${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.y, 0.18)} },
        scale: { vec3: vec3(1.24, 1.24, 1) },
        tint: { color: "#4f5872" },
      },
    },
    plates: collection(prefabs.beltPlate, {
      from: map(range(${pixelFlowParkedPlateStops.length}), (_plate, plateIndex) => {
        const parkedX = -4.15;
        const parkedY = plateIndex === 0 ? -5.9 : plateIndex === 1 ? -4.95 : -4.0;
        return {
          pos: vec3(parkedX, parkedY, 0.2),
          beltPlateData: {
            plateIndex,
            parkedX,
            parkedY,
          },
        };
      }),
    }),
    props: collection(prefabs.prop, {
      from: map(range(${pixelFlowPropDefs.length}), (_prop, propIndex) => {
        const propCol = propIndex % 2;
        const propRow = (propIndex - propCol) / 2;
        const propTint = propIndex === 0
          ? "${pixelFlowColorTint(0)}"
          : propIndex === 1
            ? "${pixelFlowColorTint(1)}"
            : propIndex === 2
              ? "${pixelFlowColorTint(2)}"
              : "${pixelFlowColorTint(3)}";
        const homeX = propCol === 0 ? -2.8 : 2.8;
        const homeY = propRow === 0 ? -5.2 : -6.5;
        return {
          pos: vec3(homeX, homeY, 0.26),
          propData: {
            goal: propIndex,
            tint: propTint,
            homeX,
            homeY,
          },
        };
      }),
    }),
    rack: {
      onStart: {
        attachDispatch(self, world) {
          combineLatest(
            currentState(world.dropZone),
            query(
              world.plates,
              (plate) => plate.state.moving === false && plate.state.propId < 0,
            ),
            world.dropZone.state.propId,
          )
            .pipe(
              filter(
                (dispatchReady) =>
                  dispatchReady[0] === "occupied" &&
                  dispatchReady[2] >= 0 &&
                  dispatchReady[1].length > 0,
              ),
            )
            .subscribe((dispatchReady) => {
              const queuedPropId = dispatchReady[2];
              if (!world.plates[0].state.moving && world.plates[0].state.propId < 0) {
                sendState(world.plates[0], "LOAD", {
                  nextPropId: queuedPropId,
                });
                sendState(world.props[queuedPropId], "DISPATCH_TO_BELT");
                sendState(world.dropZone, "CLEAR");
              } else if (!world.plates[1].state.moving && world.plates[1].state.propId < 0) {
                sendState(world.plates[1], "LOAD", {
                  nextPropId: queuedPropId,
                });
                sendState(world.props[queuedPropId], "DISPATCH_TO_BELT");
                sendState(world.dropZone, "CLEAR");
              } else if (!world.plates[2].state.moving && world.plates[2].state.propId < 0) {
                sendState(world.plates[2], "LOAD", {
                  nextPropId: queuedPropId,
                });
                sendState(world.props[queuedPropId], "DISPATCH_TO_BELT");
                sendState(world.dropZone, "CLEAR");
              }
            });
        },
      },
    },
    hudScore: {
      components: {
        space: {
          screen: true,
          zIndex: 90,
        },
        pos: {
          pos: vec3(20, 18, 0),
        },
        size: {
          width: 220,
          height: 36,
        },
        anchor: {
          x: 0,
          y: 0,
        },
        text: {
          value: "SCORE: 0",
          color: "#ffffff",
          fontSize: 26,
          align: "left",
        },
      },
      onUpdate: {
        sync(self, world) {
          setText("SCORE: " + world.game.state.score);
        },
      },
    },
    hudTimer: {
      components: {
        space: {
          screen: true,
          zIndex: 90,
        },
        pos: {
          pos: vec3(342, 18, 0),
        },
        size: {
          width: 180,
          height: 36,
        },
        anchor: {
          x: 1,
          y: 0,
        },
        text: {
          value: "TIME: 45",
          color: "#ffffff",
          fontSize: 26,
          align: "right",
        },
      },
      onUpdate: {
        sync(self, world) {
          setText("TIME: " + world.game.state.timeLeft);
        },
      },
    }
  },
};
`.trim();
}

const templates = {
  tapCollectPrototype: {
    title: "Tap and collect prototype",
    src: `
const config = {
  background: "#0f1320",
};

const models = {
  orb: "./orb.glb",
  pedestal: "./pedestal.glb",
};

const sounds = {
  collect: "./collect.mp3",
};

const root = {
  children: {
    pedestalBase: {
      components: {
        model: { model: pedestal },
        pos: { pos: vec3(0, -1.5, 0) },
        scale: { vec3: vec3(4, 0.5, 4) },
      },
    },
    collectible: {
      components: {
        model: { model: orb },
        pos: { pos: vec3(0, 0.35, 0) },
        rotate: { rotation: vec3(0, 180, 0) },
        scale: { vec3: vec3(0.9, 0.9, 0.9) },
      },
      onStart: {
        attach(self, world) {
          fromEvent("pointerdown").subscribe((_event) => {
            if (hitsPointer(self)) {
              destroy(self);
            }
          });
        },
      },
      onUpdate: {
        spin(self, world) {
          rotateBy(45);
        },
      },
    },
  },
};
`.trim(),
  },
  raycastLanePrototype: {
    title: "Raycast lane",
    src: `
const config = {
  background: "#0f1320",
};

const models = {
  orb: "./orb.glb",
  pedestal: "./pedestal.glb",
};

const prefabs = {
  laneTarget: {
    state: {
      points: 1,
    },
    components: {
      model: { model: orb },
      pos: { pos: vec3(0, 0, 0) },
      scale: { vec3: vec3(0.7, 0.7, 0.7) },
      raycastable: {},
      tint: { color: "#f1c94c" },
    },
  },
};

const root = {
  children: {
    laneBase: {
      components: {
        model: { model: pedestal },
        pos: { pos: vec3(0, -1.5, 0) },
        scale: { vec3: vec3(5.6, 0.5, 2.1) },
        tint: { color: "#30364d" },
      },
      onStart: {
        scanLane(self, world) {
          fromEvent("pointerdown").subscribe((_event) => {
            if (hitsPointer(self)) {
              const hits = raycast({
                origin: vec3(-2.2, 0.35, 0),
                direction: vec3(1, 0, 0),
              });
              if (hits.length > 0) {
                const firstHit = hits[0];
                destroy(firstHit.target);
              }
            }
          });
        },
      },
    },
    scanner: {
      components: {
        model: { model: orb },
        pos: { pos: vec3(-1.85, -0.55, 0) },
        scale: { vec3: vec3(0.48, 0.48, 0.48) },
        tint: { color: "#5f84f2" },
      },
      onStart: {
        scan(self, world) {
          fromEvent("pointerdown").subscribe((_event) => {
            if (hitsPointer(self)) {
              const hits = raycast({
                origin: vec3(-2.2, 0.35, 0),
                direction: vec3(1, 0, 0),
              });
              if (hits.length > 0) {
                const firstHit = hits[0];
                destroy(firstHit.target);
              }
            }
          });
        },
      },
    },
    targets: collection(prefabs.laneTarget, {
      from: map(range(3), (_item, index) => ({
        pos: vec3((-0.8 + (index * 1.2)), 0.35, 0),
        points: index + 1,
      })),
    }),
  },
};
`.trim(),
  },
  sideSpritePrototype: {
    title: "Side sprite alignment",
    src: `
const config = {
  background: "#0f1320",
  space: "side2d",
};

const sprites = {
  wallPanel: "./pixelflow/props/prop-square.png",
  groundStrip: "./pixelflow/belt/belt-strip.png",
};

const root = {
  children: {
    wallSprite: {
      components: {
        sprite: {
          source: wallPanel
        },
        pos: { pos: vec2(0, 0.6) },
        scale: { vec3: vec3(1.3, 1.3, 1.3) },
        tint: { color: "#5f84f2" },
      },
    },
    floorSprite: {
      components: {
        sprite: {
          source: groundStrip,
          align: "ground"
        },
        pos: { pos: vec2(0, -0.9) },
        scale: { vec3: vec3(3.8, 1, 0.8) },
        tint: { color: "#41465c" },
      },
    },
  },
};
`.trim(),
  },
  boardAxisPrototype: {
    title: "Board axis proof",
    src: `
const config = {
  background: "#0f1320",
  space: "board2d",
};

const sprites = {
  marker: "./pixelflow/props/prop-square.png",
};

const root = {
  children: {
    leftMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec2(-4, 0) },
        scale: { vec3: vec3(0.8, 0.8, 0.8) },
        tint: { color: "#ea6658" },
      },
    },
    rightMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec2(4, 0) },
        scale: { vec3: vec3(0.8, 0.8, 0.8) },
        tint: { color: "#42b86c" },
      },
    },
    bottomMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec2(0, -3) },
        scale: { vec3: vec3(0.8, 0.8, 0.8) },
        tint: { color: "#5f84f2" },
      },
    },
    topMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec2(0, 3) },
        scale: { vec3: vec3(0.8, 0.8, 0.8) },
        tint: { color: "#f1c94c" },
      },
    },
    backMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec3(0, 0, 0.1) },
        scale: { vec3: vec3(1.1, 1.1, 1.1) },
        tint: { color: "#41465c" },
      },
    },
    frontMarker: {
      components: {
        sprite: { source: marker },
        pos: { pos: vec3(0, 0, 0.4) },
        scale: { vec3: vec3(0.6, 0.6, 0.6) },
        tint: { color: "#ffffff" },
      },
    },
  },
};
`.trim(),
  },
  whiteoutSurvivalPrototype: {
    title: "Whiteout survival",
    src: buildWhiteoutSurvivalTemplate(),
  },
  pixelFlowPrototype: {
    title: "Pixel flow",
    src: buildPixelFlowTemplate(),
  },
} as const;

export default templates;
