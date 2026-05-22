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
    home: { x: -2.8, z: -5.2 },
  },
  {
    name: "greenProp",
    goal: 1,
    tint: "#42b86c",
    stock: 20,
    rackTint: "#284f37",
    home: { x: 2.8, z: -5.2 },
  },
  {
    name: "blueProp",
    goal: 2,
    tint: "#5f84f2",
    stock: 20,
    rackTint: "#283f63",
    home: { x: -2.8, z: -6.5 },
  },
  {
    name: "yellowProp",
    goal: 3,
    tint: "#f1c94c",
    stock: 20,
    rackTint: "#6c5622",
    home: { x: 2.8, z: -6.5 },
  },
] as const;

const pixelFlowGrid = [
  [0, 1, 2, 3, 0, 1, 2],
  [3, 0, 1, 2, 3, 0, 1],
  [2, 3, 0, 1, 2, 3, 0],
  [1, 2, 3, 0, 1, 2, 3],
  [0, 1, 2, 3, 0, 1, 2],
] as const;

const pixelFlowConveyorStops = [
  { x: 3.8, z: -1.6 },
  { x: 3.8, z: -0.4 },
  { x: 3.8, z: 0.8 },
  { x: 3.8, z: 2.0 },
  { x: 2.4, z: 3.2 },
  { x: 0.8, z: 3.2 },
  { x: -0.8, z: 3.2 },
  { x: -2.4, z: 3.2 },
  { x: -3.8, z: 3.2 },
  { x: -3.8, z: 2.0 },
  { x: -3.8, z: 0.8 },
  { x: -3.8, z: -0.4 },
  { x: -3.8, z: -1.6 },
] as const;

const pixelFlowParkedPlateStops = [
  { x: 5.45, z: -5.9 },
  { x: 5.45, z: -4.95 },
  { x: 5.45, z: -4.0 },
] as const;

const pixelFlowBoardOrigin = { x: -2.1, z: 2.0 };
const pixelFlowBoardStep = { x: 0.72, z: -0.72 };
const pixelFlowDropZone = { x: 0, z: -3.4 };
const pixelFlowBoardCenter = { x: 0, z: 0.6 };
const pixelFlowBoardSize = { x: 7.2, z: 5.4 };
const pixelFlowBoardRows = pixelFlowGrid.length;
const pixelFlowBoardCols = pixelFlowGrid[0].length;

function pixelFlowVec3(x: number, z: number, y = 0.18) {
  return `vec3(${x}, ${y}, ${z})`;
}

function pixelFlowColorTint(goal: number) {
  return pixelFlowPropDefs[goal]!.tint;
}

function pixelFlowPixelName(row: number, col: number) {
  return `pixel_${row}_${col}`;
}

function buildPixelFlowPixel(row: number, col: number, goal: number) {
  const x = pixelFlowBoardOrigin.x + col * pixelFlowBoardStep.x;
  const z = pixelFlowBoardOrigin.z + row * pixelFlowBoardStep.z;
  const liveVec = pixelFlowVec3(x, z, 0.24);
  const hiddenVec = pixelFlowVec3(20 + col, 20 + row, 0.24);
  const neighbours = [
    row === 0 ? "true" : `!world.${pixelFlowPixelName(row - 1, col)}.state.alive`,
    row === pixelFlowBoardRows - 1
      ? "true"
      : `!world.${pixelFlowPixelName(row + 1, col)}.state.alive`,
    col === 0 ? "true" : `!world.${pixelFlowPixelName(row, col - 1)}.state.alive`,
    col === pixelFlowBoardCols - 1
      ? "true"
      : `!world.${pixelFlowPixelName(row, col + 1)}.state.alive`,
  ].join(" || ");

  return `${pixelFlowPixelName(row, col)}: {
      state: {
        alive: true,
        perimeter: true,
        goal: ${goal},
      },
      components: {
        model: { model: orb },
        pos: { pos: ${liveVec} },
        scale: { scalar: 0.22 },
        tint: { color: "${pixelFlowColorTint(goal)}" },
        visible: { visible: self.state.alive },
      },
      systems: {
        updatePixel(self, world) {
          if (self.state.alive) {
            moveTo(${liveVec});
          } else {
            moveTo(${hiddenVec});
          }

          self.state.perimeter = self.state.alive && (${neighbours});
        },
      },
    }`;
}

function buildPixelFlowBoardPixels() {
  return pixelFlowGrid
    .flatMap((row, rowIndex) =>
      row.map((goal, colIndex) => buildPixelFlowPixel(rowIndex, colIndex, goal)),
    )
    .join(",\n    ");
}

function buildPixelFlowAttackCandidates(order: ReadonlyArray<readonly [number, number]>) {
  return order
    .map(([row, col], index) => {
      const prefix = index === 0 ? "if" : "else if";
      const name = pixelFlowPixelName(row, col);
      return `${prefix} (world.${name}.state.alive && world.${name}.state.perimeter && world.${name}.state.goal === self.state.goal) {
              world.${name}.state.alive = false;
              self.state.stock = self.state.stock - 1;
            }`;
    })
    .join(" ");
}

function buildPixelFlowAttackLogic() {
  const byRight = Array.from({ length: pixelFlowBoardCols }, (_, col) =>
    Array.from(
      { length: pixelFlowBoardRows },
      (_, row) => [pixelFlowBoardRows - 1 - row, pixelFlowBoardCols - 1 - col] as const,
    ),
  ).flat();
  const byTop = Array.from({ length: pixelFlowBoardRows }, (_, row) =>
    Array.from(
      { length: pixelFlowBoardCols },
      (_, col) => [row, pixelFlowBoardCols - 1 - col] as const,
    ),
  ).flat();
  const byLeft = Array.from({ length: pixelFlowBoardCols }, (_, col) =>
    Array.from({ length: pixelFlowBoardRows }, (_, row) => [row, col] as const),
  ).flat();

  return `if (self.state.active && self.state.cooldown <= 0 && self.state.progress <= 3 && self.state.stock > 0) {
            ${buildPixelFlowAttackCandidates(byRight)}
          }

          if (self.state.active && self.state.cooldown <= 0 && self.state.progress >= 4 && self.state.progress <= 8 && self.state.stock > 0) {
            ${buildPixelFlowAttackCandidates(byTop)}
          }

          if (self.state.active && self.state.cooldown <= 0 && self.state.progress >= 9 && self.state.stock > 0) {
            ${buildPixelFlowAttackCandidates(byLeft)}
          }`;
}

function buildPixelFlowProp(def: (typeof pixelFlowPropDefs)[number]) {
  const homeVec = pixelFlowVec3(def.home.x, def.home.z, 0.26);
  const buildPlateFollowBranches = (plateName: string) =>
    pixelFlowConveyorStops
      .map(
        (stop, index) => `if (world.${plateName}.state.progress === ${index}) {
              moveTo(${pixelFlowVec3(stop.x, stop.z, 0.54)});
            }`,
      )
      .join(" else ");
  const plate1FollowBranches = buildPlateFollowBranches("plate1");
  const plate2FollowBranches = buildPlateFollowBranches("plate2");
  const plate3FollowBranches = buildPlateFollowBranches("plate3");

  return `${def.name}: {
      state: {
        dragging: false,
        overDropZone: false,
        stock: ${def.stock},
        goal: ${def.goal},
      },
      components: {
        draggable: { dragging: self.state.dragging },
        model: { model: orb },
        pos: { pos: ${homeVec} },
        scale: { scalar: 0.44 },
        tint: { color: "${def.tint}" },
      },
      systems: {
        settleHome(self, world) {
          if (world.dropZone.state.occupied && world.dropZone.state.propId === ${def.goal}) {
            moveTo(${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.z, 0.54)});
          } else if (world.plate1.state.active && world.plate1.state.propId === ${def.goal}) {
            ${plate1FollowBranches}
          } else if (world.plate2.state.active && world.plate2.state.propId === ${def.goal}) {
            ${plate2FollowBranches}
          } else if (world.plate3.state.active && world.plate3.state.propId === ${def.goal}) {
            ${plate3FollowBranches}
          } else if (!self.state.dragging) {
            moveTo(${homeVec});
          }
        },
      },
      events: {
        startDrag: dragStart((self, world) => {
          self.state.dragging = true;
        }),
        enterDropZone: enter(dropZone, (self, world) => {
          self.state.overDropZone = true;
        }),
        exitDropZone: exit(dropZone, (self, world) => {
          self.state.overDropZone = false;
        }),
        followDrag: dragMove((self, world) => {
          moveTo(pointer);
        }),
        endDrag: dragEnd((self, world) => {
          self.state.dragging = false;

          if (self.state.stock > 0 && !world.dropZone.state.occupied && self.state.overDropZone) {
            world.dropZone.state.occupied = true;
            world.dropZone.state.goal = self.state.goal;
            world.dropZone.state.stock = self.state.stock;
            world.dropZone.state.propId = ${def.goal};
            self.state.overDropZone = false;
          } else {
            moveTo(${homeVec});
          }
        }),
      },
    }`;
}

function buildPixelFlowPlate(name: string, parked: (typeof pixelFlowParkedPlateStops)[number]) {
  const parkedVec = pixelFlowVec3(parked.x, parked.z, 0.2);
  const pathRender = pixelFlowConveyorStops
    .map(
      (stop, index) => `if (self.state.active && self.state.progress === ${index}) {
              render(conveyorPlate, {
                pos: { pos: ${pixelFlowVec3(stop.x, stop.z, 0.2)} },
              });
            }`,
    )
    .join("\n            ");

  const returnLogic = pixelFlowPropDefs
    .map((def) => {
      return `if (self.state.propId === ${def.goal}) {
              world.${def.name}.state.stock = self.state.stock;
            }`;
    })
    .join(" else ");

  const removeLogic = pixelFlowPropDefs
    .map((def) => {
      return `if (self.state.propId === ${def.goal}) {
              world.${def.name}.state.stock = 0;
              destroy(${def.name});
            }`;
    })
    .join(" else ");

  return `${name}: {
      state: {
        active: false,
        goal: 0,
        stock: 0,
        progress: 0,
        cooldown: 0,
        propId: -1,
      },
      systems: {
        cyclePlate(self, world) {
          if (self.state.active && self.state.cooldown > 0) {
            self.state.cooldown = self.state.cooldown - dt;
          }

          ${buildPixelFlowAttackLogic()}

          if (self.state.active && self.state.stock <= 0) {
            ${removeLogic}
            self.state.active = false;
            self.state.goal = 0;
            self.state.progress = 0;
            self.state.cooldown = 0;
            self.state.propId = -1;
          } else if (self.state.active && self.state.cooldown <= 0 && self.state.progress < ${
            pixelFlowConveyorStops.length - 1
          }) {
            self.state.progress = self.state.progress + 1;
            self.state.cooldown = 0.42;
          } else if (self.state.active && self.state.cooldown <= 0 && self.state.progress === ${
            pixelFlowConveyorStops.length - 1
          }) {
            ${returnLogic}
            self.state.active = false;
            self.state.goal = 0;
            self.state.progress = 0;
            self.state.cooldown = 0;
            self.state.propId = -1;
          }

          if (!self.state.active) {
            render(conveyorPlate, {
              pos: { pos: ${parkedVec} },
              tint: { color: "#4f5362" },
            });
          } else {
            ${pathRender}
          }
        },
      },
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
    systems: {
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
  view: "isometric",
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
      systems: {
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
      systems: {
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
      systems: {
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
  const pixelEntries = buildPixelFlowBoardPixels();
  const propEntries = pixelFlowPropDefs.map(buildPixelFlowProp).join(",\n    ");
  const plateEntries = pixelFlowParkedPlateStops
    .map((stop, index) => buildPixelFlowPlate(`plate${index + 1}`, stop))
    .join(",\n    ");
  const conveyorPadRenders = pixelFlowConveyorStops
    .map(
      (stop) => `render(conveyorPad, {
          pos: { pos: ${pixelFlowVec3(stop.x, stop.z, 0.14)} },
        });`,
    )
    .join("\n        ");
  const rackPadEntries = pixelFlowPropDefs
    .map((def) => {
      return `rackPad_${def.goal}: {
      components: {
        model: { model: pedestal },
        pos: { pos: ${pixelFlowVec3(def.home.x, def.home.z, 0.18)} },
        scale: { vec3: vec3(0.92, 0.14, 0.92) },
        tint: { color: "${def.rackTint}" },
      },
    }`;
    })
    .join(",\n    ");

  return `
const models = {
  orb: "./orb.glb",
  pedestal: "./pedestal.glb",
};

const prefabs = {
  boardPixel: {
    components: {
      model: { model: orb },
      scale: { scalar: 0.2 },
    },
  },
  conveyorPad: {
    components: {
      model: { model: pedestal },
      scale: { vec3: vec3(0.7, 0.1, 0.7) },
      tint: { color: "#3b4258" },
    },
  },
  conveyorPlate: {
    components: {
      model: { model: pedestal },
      scale: { vec3: vec3(0.54, 0.16, 0.54) },
      tint: { color: "#71778f" },
    },
  },
};

const config = {
  background: "#0f1320",
  view: "topdown",
};

const root = {
  children: {
    boardSurface: {
      components: {
        model: { model: pedestal },
        pos: { pos: ${pixelFlowVec3(pixelFlowBoardCenter.x, pixelFlowBoardCenter.z, 0.1)} },
        scale: { vec3: vec3(${pixelFlowBoardSize.x}, 0.16, ${pixelFlowBoardSize.z}) },
        tint: { color: "#181d2c" },
      },
    },
    rack: {
      systems: {
        dispatchWaitingProp(self, world) {
          if (world.dropZone.state.occupied) {
            if (!world.plate1.state.active) {
              world.plate1.state.active = true;
              world.plate1.state.goal = world.dropZone.state.goal;
              world.plate1.state.stock = world.dropZone.state.stock;
              world.plate1.state.progress = 0;
              world.plate1.state.cooldown = 0.42;
              world.plate1.state.propId = world.dropZone.state.propId;
              world.dropZone.state.occupied = false;
              world.dropZone.state.goal = 0;
              world.dropZone.state.stock = 0;
              world.dropZone.state.propId = -1;
            } else if (!world.plate2.state.active) {
              world.plate2.state.active = true;
              world.plate2.state.goal = world.dropZone.state.goal;
              world.plate2.state.stock = world.dropZone.state.stock;
              world.plate2.state.progress = 0;
              world.plate2.state.cooldown = 0.42;
              world.plate2.state.propId = world.dropZone.state.propId;
              world.dropZone.state.occupied = false;
              world.dropZone.state.goal = 0;
              world.dropZone.state.stock = 0;
              world.dropZone.state.propId = -1;
            } else if (!world.plate3.state.active) {
              world.plate3.state.active = true;
              world.plate3.state.goal = world.dropZone.state.goal;
              world.plate3.state.stock = world.dropZone.state.stock;
              world.plate3.state.progress = 0;
              world.plate3.state.cooldown = 0.42;
              world.plate3.state.propId = world.dropZone.state.propId;
              world.dropZone.state.occupied = false;
              world.dropZone.state.goal = 0;
              world.dropZone.state.stock = 0;
              world.dropZone.state.propId = -1;
            }
          }
        },
        renderConveyorPads(self, world) {
        ${conveyorPadRenders}
        },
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
        model: { model: pedestal },
        pos: { pos: ${pixelFlowVec3(pixelFlowDropZone.x, pixelFlowDropZone.z, 0.18)} },
        scale: { vec3: vec3(1.1, 0.16, 1.1) },
        tint: { color: "#41465c" },
      },
    },
    ${rackPadEntries},
    ${pixelEntries},
    ${propEntries},
    ${plateEntries}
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
      systems: {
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
