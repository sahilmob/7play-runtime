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

const pixelFlowConveyorStops = [
  { x: 3.8, y: -1.6 },
  { x: 3.8, y: -0.88 },
  { x: 3.8, y: -0.16 },
  { x: 3.8, y: 0.56 },
  { x: 3.8, y: 1.28 },
  { x: 3.8, y: 2.0 },
  { x: 3.8, y: 2.72 },
  { x: 3.8, y: 3.2 },
  { x: 3.08, y: 3.2 },
  { x: 2.36, y: 3.2 },
  { x: 1.64, y: 3.2 },
  { x: 0.92, y: 3.2 },
  { x: 0.2, y: 3.2 },
  { x: -0.52, y: 3.2 },
  { x: -1.24, y: 3.2 },
  { x: -1.96, y: 3.2 },
  { x: -2.68, y: 3.2 },
  { x: -3.4, y: 3.2 },
  { x: -3.8, y: 3.2 },
  { x: -3.8, y: 2.48 },
  { x: -3.8, y: 1.76 },
  { x: -3.8, y: 1.04 },
  { x: -3.8, y: 0.32 },
  { x: -3.8, y: -0.4 },
  { x: -3.8, y: -1.12 },
  { x: -3.8, y: -1.6 },
] as const;

const pixelFlowRightRailLastSegment = 6;
const pixelFlowTopRailLastSegment = 17;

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
const pixelFlowConveyorRailHeight = pixelFlowConveyorTopY - pixelFlowConveyorBottomY;
const pixelFlowConveyorRailCenterY = (pixelFlowConveyorTopY + pixelFlowConveyorBottomY) / 2;
const pixelFlowConveyorTopWidth = pixelFlowConveyorRailX * 2;
const pixelFlowBoardRows = pixelFlowGrid.length;
const pixelFlowBoardCols = pixelFlowGrid[0].length;
function pixelFlowVec2(x: number, y: number) {
  return `vec2(${x}, ${y})`;
}

function pixelFlowVec3(x: number, y: number, z = 0.18) {
  return `vec3(${x}, ${y}, ${z})`;
}

function pixelFlowVec2List(stops: ReadonlyArray<{ x: number; y: number }>) {
  return `[${stops.map((stop) => pixelFlowVec2(stop.x, stop.y)).join(", ")}]`;
}

function pixelFlowColorTint(goal: number) {
  return pixelFlowPropDefs[goal]!.tint;
}

function buildPixelFlowAttackLogic(plateRef: string) {
  return `if (pathActive(self) && ${plateRef}.stock > 0) {
            const plateSegment = pathSegment(self);
            const platePosition = pathPosition(self);
            const attackDirection = plateSegment <= ${pixelFlowRightRailLastSegment}
              ? vec2(-1, 0)
              : plateSegment <= ${pixelFlowTopRailLastSegment}
                ? vec2(0, -1)
                : vec2(1, 0);

            const hits = raycast({
              origin: vec3(platePosition.x, platePosition.y, platePosition.z),
              direction: attackDirection,
            });
            if (hits.length > 0) {
              const firstHit = hits[0];
              const hitIndex = firstHit.itemIndex;
              if (hitIndex >= 0 && world.cells[hitIndex].state.goal === ${plateRef}.goal) {
                destroy(world.cells[hitIndex]);
                world.game.state.score = world.game.state.score + 1;
                ${plateRef}.stock = ${plateRef}.stock - 1;
              }
            }
          }`;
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
      regrowTimer: 0,
      depleted: false,
    },
    components: {
      model: { model: tree },
      pos: { pos: vec3(0, 0.1, 0) },
      scale: { scalar: 0.52 },
      visible: { visible: !self.state.depleted },
    },
    onUpdate: {
      updateTree(self, world) {
        if (self.state.stock <= 0 && !self.state.depleted) {
          self.state.depleted = true;
          self.state.regrowTimer = self.state.regrowDelay;
        }

        if (self.state.depleted && self.state.regrowTimer > 0) {
          self.state.regrowTimer = self.state.regrowTimer - dt;
        }

        if (self.state.depleted && self.state.regrowTimer <= 0) {
          self.state.stock = 1;
          self.state.depleted = false;
          self.state.regrowTimer = 0;
        }

        if (self.state.depleted) {
          render(bareStump, {
            pos: { pos: vec3(0, 0.1, 0) },
          });
        }

        whileOverlapping(worker, (self, world) => {
          if (world.worker.state.carried < world.worker.state.capacity && self.state.stock > 0) {
            self.state.stock = 0;
            world.worker.state.carried = world.worker.state.carried + 1;
          }
        });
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
            world.worker.state.capacity = 3;
          }

          if (self.state.progress >= 7) {
            world.worker.state.capacity = 4;
          }

          whileOverlapping(worker, (self, world) => {
            if (world.worker.state.carried > 0 && self.state.progress < self.state.goal) {
              self.state.progress = self.state.progress + 1;
              world.worker.state.carried = world.worker.state.carried - 1;
            }
          });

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
  const defaultActivePlateByPropId = pixelFlowPropDefs.map(() => "-1").join(", ");

  return `
const sprites = {
  beltStrip: "./pixelflow/belt/belt-strip.png",
  beltStripVertical: "./pixelflow/belt/belt-strip-vertical.png",
  beltTile: "./pixelflow/belt/belt-tile.png",
  propSquare: "./pixelflow/props/prop-square.png",
  propSquareInset: "./pixelflow/props/prop-square-inset.png",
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
  beltPlate: {
    state: {
      goal: 0,
      stock: 0,
      propId: -1,
      parkedX: 0,
      parkedY: 0,
    },
    components: {
      pathFollow: {
        points: ${pixelFlowVec2List(pixelFlowConveyorStops)},
        speed: 1.72,
        orient: "tangent",
      },
      sprite: { source: propSquareInset },
      scale: { vec3: vec3(0.58, 1, 0.58) },
      tint: { color: "#71778f" },
    },
    fsm: {
      initial: "parked",
      states: {
        parked: {
          DISPATCH_TO_BELT: "carrying",
        },
        carrying: {
          COMPLETE: "parked",
          DEPLETE: "parked",
        },
      },
      onEnter: {
        carrying(self, world) {
          startPath(self);
        },
      },
      onExit: {
        carrying(self, world) {
          stopPath(self);
        },
      },
      onUpdate: {
        parked(self, world) {
          rotateTo(0);
          moveTo(vec3(self.state.parkedX, self.state.parkedY, 0.2));
        },
        carrying(self, world) {
          ${buildPixelFlowAttackLogic("self.state")}

          if (self.state.stock <= 0) {
            world.props[self.state.propId].state.stock = 0;
            sendState(world.props[self.state.propId], "DEPLETE");
            world.rack.state.activePlateByPropId[self.state.propId] = -1;
            self.state.goal = 0;
            self.state.stock = 0;
            self.state.propId = -1;
            sendState(self, "DEPLETE");
          } else if (pathComplete(self)) {
            world.props[self.state.propId].state.stock = self.state.stock;
            sendState(world.props[self.state.propId], "RETURN_HOME");
            world.rack.state.activePlateByPropId[self.state.propId] = -1;
            self.state.goal = 0;
            self.state.stock = 0;
            self.state.propId = -1;
            sendState(self, "COMPLETE");
          }
        },
      },
    },
  },
  rackPad: {
    state: {
      tint: "#ffffff",
    },
    components: {
      sprite: { source: propSquareInset },
      scale: { vec3: vec3(1.04, 1, 1.04) },
      tint: { color: self.state.tint },
    },
  },
  boardPixel: {
    state: {
      goal: 0,
      tint: "#ffffff",
    },
    components: {
      sprite: {
        source: self.state.goal === 0
          ? pixelRed
          : self.state.goal === 1
            ? pixelGreen
            : self.state.goal === 2
              ? pixelBlue
              : pixelYellow,
      },
      scale: { scalar: 0.26 },
      raycastable: {},
      tint: { color: self.state.tint },
    },
  },
  prop: {
    state: {
      stock: 20,
      goal: 0,
      tint: "#ffffff",
      homeX: 0,
      homeY: 0,
    },
    components: {
      draggable: {},
      pathFollow: {
        points: ${pixelFlowVec2List(pixelFlowConveyorStops)},
        speed: 1.72,
        orient: "tangent",
        offset: vec3(0, 0, 0.34),
      },
      sprite: { source: propSquare },
      scale: { scalar: 0.62 },
      tint: { color: self.state.tint },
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
      onEnter: {
        onBelt(self, world) {
          startPath(self);
        },
        depleted(self, world) {
          destroy(self);
        },
      },
      onExit: {
        onBelt(self, world) {
          stopPath(self);
        },
      },
      onUpdate: {
        inDropZone(self, world) {
          rotateTo(0);
          moveTo(${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.y, 0.58)});
        },
        atHome(self, world) {
          rotateTo(0);
          moveTo(vec3(self.state.homeX, self.state.homeY, 0.3));
        },
        onBelt(self, world) {
          const plateIndex = world.rack.state.activePlateByPropId[self.state.goal];
          if (plateIndex >= 0) {
            const liveStock = world.plates[plateIndex].state.stock;
            if (liveStock < self.state.stock) {
              playSoundOnce("collect", { volume: 0.35 });
            }
            self.state.stock = liveStock;
          }
        },
      },
    },
    events: {
      startDrag: dragStart((self, world) => {
        if (matchesState(self, "depleted")) {
          return;
        }

        if (matchesState(self, "inDropZone")) {
          world.dropZone.state.occupied = false;
          world.dropZone.state.goal = 0;
          world.dropZone.state.stock = 0;
          world.dropZone.state.propId = -1;
        }

        sendState(self, "START_DRAG");
      }),
      followDrag: dragMove((self, world) => {
        moveTo(pointer);
      }),
      endDrag: dragEnd((self, world) => {
        if (self.state.stock > 0 && !world.dropZone.state.occupied && isOverlapping(dropZone)) {
          world.dropZone.state.occupied = true;
          world.dropZone.state.goal = self.state.goal;
          world.dropZone.state.stock = self.state.stock;
          world.dropZone.state.propId = self.state.goal;
          sendState(self, "DROP_TO_ZONE");
        } else {
          sendState(self, "CANCEL_DRAG");
        }
      }),
    },
  },
  propCounter: {
    state: {
      goal: 0,
    },
    components: {
      space: {
        screen: true,
        zIndex: 80,
      },
      pos: {
        pos: vec3(0, -34, 0),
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
        target: world.props[self.state.goal],
      },
    },
    onUpdate: {
      sync(self, world) {
        const propId = self.state.goal;
        const activePlateIndex = world.rack.state.activePlateByPropId[propId];

        if (world.dropZone.state.occupied && world.dropZone.state.propId === propId) {
          setText("" + world.dropZone.state.stock);
        } else if (activePlateIndex >= 0) {
          setText("" + world.plates[activePlateIndex].state.stock);
        } else {
          setText("" + world.props[propId].state.stock);
        }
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
        tickCooldown: 1,
      },
      onUpdate: {
        tick(self, world) {
          if (self.state.timeLeft > 0) {
            self.state.tickCooldown = self.state.tickCooldown - dt;
            if (self.state.tickCooldown <= 0) {
              self.state.timeLeft = self.state.timeLeft - 1;
              self.state.tickCooldown = self.state.tickCooldown + 1;
              if (self.state.timeLeft < 0) {
                self.state.timeLeft = 0;
              }
            }
          }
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
          const cellGoal = (cellCol - cellRow + 4) % 4;
          return {
            pos: vec3(cellPos.x, cellPos.y, 0.24),
            goal: cellGoal,
            tint: cellGoal === 0
              ? "${pixelFlowColorTint(0)}"
              : cellGoal === 1
                ? "${pixelFlowColorTint(1)}"
                : cellGoal === 2
                  ? "${pixelFlowColorTint(2)}"
                  : "${pixelFlowColorTint(3)}",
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
          tint: padIndex === 0
            ? "${pixelFlowPropDefs[0]!.rackTint}"
            : padIndex === 1
              ? "${pixelFlowPropDefs[1]!.rackTint}"
              : padIndex === 2
                ? "${pixelFlowPropDefs[2]!.rackTint}"
                : "${pixelFlowPropDefs[3]!.rackTint}",
        };
      }),
    }),
    rack: {
      state: {
        activePlateByPropId: [${defaultActivePlateByPropId}],
      },
      fsm: {
        initial: "idle",
        states: {
          idle: {
            QUEUE_READY: "dispatching",
          },
          dispatching: {
            DISPATCHED: "idle",
          },
        },
        onUpdate: {
          idle(self, world) {
            if (world.dropZone.state.occupied) {
              sendState(self, "QUEUE_READY");
            }
          },
          dispatching(self, world) {
            const activePlateByPropId = self.state.activePlateByPropId;
            const plateIndexes = range(${pixelFlowParkedPlateStops.length});

            if (!world.dropZone.state.occupied) {
              sendState(self, "DISPATCHED");
            } else {
              for (const plateIndex of plateIndexes) {
                if (
                  world.dropZone.state.occupied &&
                  !pathActive(world.plates[plateIndex]) &&
                  world.plates[plateIndex].state.propId < 0
                ) {
                  world.plates[plateIndex].state.goal = world.dropZone.state.goal;
                  world.plates[plateIndex].state.stock = world.dropZone.state.stock;
                  world.plates[plateIndex].state.propId = world.dropZone.state.propId;
                  activePlateByPropId[world.plates[plateIndex].state.propId] = plateIndex;
                  sendState(world.plates[plateIndex], "DISPATCH_TO_BELT");
                  startPath(world.props[world.dropZone.state.propId]);
                  sendState(world.props[world.dropZone.state.propId], "DISPATCH_TO_BELT");
                  world.dropZone.state.occupied = false;
                  world.dropZone.state.goal = 0;
                  world.dropZone.state.stock = 0;
                  world.dropZone.state.propId = -1;
                  sendState(self, "DISPATCHED");
                }
              }
            }
          },
        },
      },
    },
    rackShelf: {
      components: {
        sprite: { source: propSquareInset },
        pos: { pos: vec3(0, -5.85, 0.12) },
        scale: { vec3: vec3(7.1, 3.15, 1) },
        tint: { color: "#1c2231" },
      },
    },
    leftBelt: {
      components: {
        sprite: { source: beltStripVertical },
        pos: { pos: vec3(-${pixelFlowConveyorRailX}, ${pixelFlowConveyorRailCenterY}, 0.16) },
        scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowConveyorRailHeight}, 1) },
        rotate: { rotation: vec3(0, 0, 0) },
      },
    },
    topBelt: {
      components: {
        sprite: { source: beltStrip },
        pos: { pos: vec3(0, ${pixelFlowConveyorTopY}, 0.16) },
        scale: { vec3: vec3(${pixelFlowConveyorTopWidth}, ${pixelFlowConveyorRailWidth}, 1) },
        rotate: { rotation: vec3(0, 0, 0) },
      },
    },
    rightBelt: {
      components: {
        sprite: { source: beltStripVertical },
        pos: { pos: vec3(${pixelFlowConveyorRailX}, ${pixelFlowConveyorRailCenterY}, 0.16) },
        scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowConveyorRailHeight}, 1) },
        rotate: { rotation: vec3(0, 0, 0) },
      },
    },
    leftBeltCorner: {
      components: {
        sprite: { source: beltTile },
        pos: { pos: vec3(-${pixelFlowConveyorRailX}, ${pixelFlowConveyorTopY}, 0.16) },
        scale: { vec3: vec3(${pixelFlowConveyorRailWidth}, ${pixelFlowConveyorRailWidth}, 1) },
        rotate: { rotation: vec3(0, 0, 0) },
      },
    },
    rightBeltCorner: {
      components: {
        sprite: { source: beltTile },
        pos: { pos: vec3(${pixelFlowConveyorRailX}, ${pixelFlowConveyorTopY}, 0.16) },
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
        occupied: false,
        goal: 0,
        stock: 0,
        propId: -1,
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
          parkedX,
          parkedY,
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
          goal: propIndex,
          tint: propTint,
          homeX,
          homeY,
        };
      }),
    }),
    propCounters: collection(prefabs.propCounter, {
      from: map(range(${pixelFlowPropDefs.length}), (_counter, counterIndex) => {
        return {
          pos: vec3(0, 0, 0),
          goal: counterIndex,
        };
      }),
    }),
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
      onUpdate: {
        spin(self, world) {
          rotateBy(45);
        },
      },
      events: {
        collectTap: touchStart((self, world) => {
          playSoundOnce(collect, { volume: 1 });
          destroy(self);
        }),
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
      events: {
        scanLane: touchStart((self, world) => {
          const hits = raycast({
            origin: vec3(-2.2, 0.35, 0),
            direction: vec3(1, 0, 0),
          });
          if (hits.length > 0) {
            const firstHit = hits[0];
            destroy(firstHit.target);
          }
        }),
      },
    },
    scanner: {
      components: {
        model: { model: orb },
        pos: { pos: vec3(-1.85, -0.55, 0) },
        scale: { vec3: vec3(0.48, 0.48, 0.48) },
        tint: { color: "#5f84f2" },
      },
      events: {
        scan: touchStart((self, world) => {
          const hits = raycast({
            origin: vec3(-2.2, 0.35, 0),
            direction: vec3(1, 0, 0),
          });
          if (hits.length > 0) {
            const firstHit = hits[0];
            destroy(firstHit.target);
          }
        }),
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
