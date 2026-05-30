import { describe, expect, it } from "vitest";

import { compileSevenPlayTs } from "@7play/ts-frontend";

describe("generate/threejs", () => {
  it("should generate the representative threejs subset in the old backend shape", () => {
    const result = compileSevenPlayTs(
      `
        const models = {
          orb: "./orb.glb"
        };

        const sounds = {
          hum: "./hum.mp3"
        };

        const config = {
          background: "linen",
          space: "world3d"
        };

        const root = {
          children: {
            runner: {
              state: {
                label: "runner",
                scored: false,
                taps: 0
              },
              components: {
                model: {
                  model: orb
                },
                pos: {
                  pos: vec3(0, 0, 0)
                },
                rotate: {
                  rotation: vec3(0, 0, 0)
                },
                visible: {
                  visible: !self.state.scored
                }
              },
              onStart: {
                tap(self, world) {
                  fromEvent("pointerdown").subscribe((_event) => {
                    if (hitsPointer(self) && !self.state.scored) {
                      self.state.scored = true;
                      self.state.taps = self.state.taps + 1;
                    }
                  });
                }
              },
              onUpdate: {
                ambience(self, world) {
                  const ambience = soundController(hum, { loop: true, volume: 0.25 });
                  toggleSound(ambience);
                },
                tick(self, world) {
                  moveBy(vec3(0, 0.1, 0));
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { addRuntimeComponent as addComponent } from "@7play/three-runtime/runtime/bitecs";`,
    );
    expect(result.code).toContain(
      `import { createStoreComponent } from "@7play/three-runtime/runtime/component-store";`,
    );
    expect(result.code).toContain(`import { Euler, Group, Vector3 } from "three";`);
    expect(result.code).toContain(
      `import { activateRuntimeEntity as __activateRuntimeEntityHelper, createCoreRuntime, createRuntimeEntity as __createRuntimeEntityHelper, deactivateRuntimeEntity as __deactivateRuntimeEntityHelper, getPrimaryCameraEntity as __getPrimaryCameraEntityHelper, queueRuntimeEntityDestroy as __queueRuntimeEntityDestroyHelper } from "@7play/three-runtime/runtime/core";`,
    );
    expect(result.code).toContain(
      `import { addFrameSystem as __addFrameSystemHelper, runRuntimeEntityUpdate as __runRuntimeEntityUpdateHelper, setRuntimeEntityUpdate as __setRuntimeEntityUpdateHelper } from "@7play/three-runtime/runtime/systems";`,
    );
    expect(result.code).toContain(
      `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
    );
    expect(result.code).toContain(
      `import { attachSound } from "@7play/three-runtime/runtime/sound";`,
    );
    expect(result.code).toContain(
      `import { attachPointerInput } from "@7play/three-runtime/runtime/pointer-input";`,
    );
    expect(result.code).toContain(`const __modelUrls = {`);
    expect(result.code).toContain(`orb: "./orb.glb"`);
    expect(result.code).toContain(`const __soundUrls = {`);
    expect(result.code).toContain(`hum: "./hum.mp3"`);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "linen", space: "world3d" });`,
    );
    expect(result.code).toContain(`attachRenderSync(__runtime);`);
    expect(result.code).toContain(`attachModelAssets(__runtime);`);
    expect(result.code).toContain(`attachMotion(__runtime);`);
    expect(result.code).toContain(`attachSound(__runtime);`);
    expect(result.code).toContain(`attachPointerInput(__runtime);`);
    expect(result.code).toContain(`await __loadModelAssets(__modelUrls);`);
    expect(result.code).toContain(`await __loadSoundAssets(__soundUrls);`);
    expect(result.code).toContain(`const root = __createRuntimeEntity(new Group());`);
    expect(result.code).toContain(`const runner = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(
      `const runner_state = createStoreComponent({ scored: "ui8", taps: "f32" });`,
    );
    expect(result.code).toContain(
      `const runner_state_strings = createStoreComponent({ label: "ui32" });`,
    );
    expect(result.code).toContain(`runner_state.scored[runner] = false;`);
    expect(result.code).toContain(`runner_state.taps[runner] = 0;`);
    expect(result.code).toContain(
      `runner_state_strings.label[runner] = __internRuntimeString(world, "runner");`,
    );
    expect(result.code).toContain(`ModelRef.label[runner] = __internRuntimeString(world, "orb");`);
    expect(result.code).toContain(`addComponent(world, ModelRef, runner);`);
    expect(result.code).toContain(`Position.x[runner] = 0;`);
    expect(result.code).toContain(`Rotation.z[runner] = 0;`);
    expect(result.code).toContain(
      `RuntimeFlags.visible[runner] = !runner_state.scored[runner] ? 1 : 0;`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: runner }, __fromEventSource("pointerdown"), (`,
    );
    expect(result.code).toContain(`if (__hitsPointer(runner) && !runner_state.scored[runner]) {`);
    expect(result.code).toContain(`runner_state.scored[runner] = true;`);
    expect(result.code).toContain(`runner_state.taps[runner] = runner_state.taps[runner] + 1;`);
    expect(result.code).toContain(`addComponent(world, Updatable, runner);`);
    expect(result.code).toContain(`__setEntityUpdate(runner, () => {`);
    expect(result.code).toContain(
      `const ambience = __createSoundController("hum", { loop: true, volume: 0.25 });`,
    );
    expect(result.code).toContain(`ambience.paused = !ambience.paused;`);
    expect(result.code).toContain(
      `import { AngularMotion, AngularVelocity, LinearMotion, LinearVelocity } from "@7play/three-runtime/runtime/components/motion";`,
    );
    expect(result.code).toContain(
      `import { attachMotion } from "@7play/three-runtime/runtime/motion";`,
    );
    expect(result.code).toContain(`addComponent(world, LinearMotion, runner);`);
    expect(result.code).toContain(`LinearMotion.x[runner] = 0;`);
    expect(result.code).toContain(`LinearMotion.y[runner] = 0.1;`);
    expect(result.code).toContain(`LinearMotion.z[runner] = 0;`);
    expect(result.code).toContain(`__start();`);
  });

  it("should lower destroy helper calls into deferred runtime destruction", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                removed: false
              },
              onUpdate: {
                vanish(self, world) {
                  if (!self.state.removed) {
                    self.state.removed = true;
                    destroy(self);
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __queueDestroyEntity = (entity, metadata) => { if (entity != null) __queueRuntimeEntityDestroyHelper(__runtime, entity, metadata); };`,
    );
    expect(result.code).toContain(`runner_state.removed[runner] = true;`);
    expect(result.code).toContain(`__queueDestroyEntity(runner);`);
  });

  it("should lower destroyed(...) observe sources into runtime destroy observers", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          cell: {
            state: {
              alive: true
            }
          }
        };

        const root = {
          children: {
            cells: collection(prefabs.cell, { from: range(3) }),
            tracker: {
              onStart: {
                watch(self, world) {
                  destroyed(world.cells).subscribe((event) => {
                    if (event.destroyerId === self) {
                      log(event.target);
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__destroyedSource(world.cells)`);
    expect(result.code).toContain(
      `const __destroyedSource = (target) => __runtimeDestroyedSourceHelper(world, target);`,
    );
  });

  it("should route authored state writes through the runtime state signal commit hook", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                scored: false,
                label: "idle"
              },
              onStart: {
                tap(self, world) {
                  fromEvent("pointerdown").subscribe((_event) => {
                  self.state.scored = true;
                  self.state.label = "active";
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { commitRuntimeStateWrite as __commitRuntimeStateWriteHelper } from "@7play/three-runtime/runtime/state-signals";`,
    );
    expect(result.code).toContain(
      `const __commitStateWrite = (storeId, field, entity, prev, next) => __commitRuntimeStateWriteHelper(world, storeId, field, entity, prev, next);`,
    );
    expect(result.code).toContain(
      `(() => { const __prev = runner_state.scored[runner]; runner_state.scored[runner] = true; __commitStateWrite("runner_state", "scored", runner, __prev, runner_state.scored[runner]); })();`,
    );
    expect(result.code).toContain(
      `(() => { const __prev = runner_state_strings.label[runner]; runner_state_strings.label[runner] = __internRuntimeString(world, "active"); __commitStateWrite("runner_state_strings", "label", runner, __prev, runner_state_strings.label[runner]); })();`,
    );
  });

  it("should lower FSM context through dedicated ECS-backed stores and signal observation", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          fsm: {
            context: {
              ready: false,
              label: "idle"
            },
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                self.fsm.context.ready.subscribe((ready) => {
                  if (!ready) {
                    self.fsm.context.ready = true;
                    self.fsm.context.label = "active";
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const root_fsm_context_state = createStoreComponent({ ready: "ui8" });`,
    );
    expect(result.code).toContain(
      `const root_fsm_context_state_strings = createStoreComponent({ label: "ui32" });`,
    );
    expect(result.code).toContain(`root_fsm_context_state.ready[root] = false;`);
    expect(result.code).toContain(
      `root_fsm_context_state_strings.label[root] = __internRuntimeString(world, "idle");`,
    );
    expect(result.code).toContain(`const __rootFsmContext = {};`);
    expect(result.code).toContain(
      `const __rootRef = { entity: root, state: {}, fsm: { context: __rootFsmContext } };`,
    );
    expect(result.code).toContain(`Object.defineProperty(__rootFsmContext, "ready", {`);
    expect(result.code).toContain(
      `__attachEntityStateMachine(root, __registerStateMachine({ initial: "idle", states: { idle: {  } } }), __rootRef.fsm.context);`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: root, state: "idle" }, __stateSource("root_fsm_context_state", "ready", root, undefined), (__observed`,
    );
    expect(result.code).toContain(
      `(() => { const __prev = root_fsm_context_state.ready[root]; root_fsm_context_state.ready[root] = true; __commitStateWrite("root_fsm_context_state", "ready", root, __prev, root_fsm_context_state.ready[root]); })();`,
    );
  });

  it("should lower helper-driven raycast flow without runtime pipe helpers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            shoot(self, world) {
              const hits = raycast({
                origin: vec3(0, 0, 0),
                direction: vec3(1, 0, 0)
              });
              const hit = hits[0];
              claimEntity(hit.target, "projectile-impact");
              destroy(hit.target);
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/pipe`);
    expect(result.code).toContain(`const hits = __raycast(`);
    expect(result.code).toContain(`__claimEntity(`);
    expect(result.code).toContain(`__queueDestroyEntity(hit.target);`);
  });

  it("should lower state-owned subscriptions into runtime observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                },
                onEnter: {
                  active(self, world) {
                    query(world.runner).subscribe((hits) => {
                      destroy(hits[0]);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { observeRuntimeObservable as __observeRuntimeObservableHelper`,
    );
    expect(result.code).toContain(
      `const __observeSource = (scope, source$, callback) => __observeRuntimeObservableHelper(world, scope, source$, callback);`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "active" }, __querySource(() => `,
    );
    expect(result.code).toContain(`__queueDestroyEntity(__observed0[0]);`);
  });

  it("should lower state observe sources into signal-backed runtime observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                ready: false
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    self.state.ready.subscribe((ready) => {
                      log(ready);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __stateSource("runner_state", "ready", runner, undefined), (__observed`,
    );
    expect(result.code).toContain(`const ready = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
  });

  it("should lower matchesState observe sources into FSM-state-backed signal observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                },
                onEnter: {
                  idle(self, world) {
                    matchesState(self, "active").subscribe((active) => {
                      log(active);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __matchesStateSource(runner, "active"), (__observed`,
    );
    expect(result.code).toContain(`console.log(__observed`);
  });

  it("should lower currentState observe sources into FSM-state-backed signal observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                },
                onEnter: {
                  idle(self, world) {
                    currentState(self).subscribe((state) => {
                      log(state);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __currentStateSource(runner), (__observed`,
    );
    expect(result.code).toContain(`console.log(__observed`);
  });

  it("should lower stateChanges observe sources into FSM transition observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                },
                onEnter: {
                  idle(self, world) {
                    stateChanges(self).subscribe((change) => {
                      log(change.to);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __stateChangesSource(runner), (__observed`,
    );
    expect(result.code).toContain(`const change = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
    expect(result.code).toContain(`.to);`);
  });

  it("should lower query observe sources into generic structured observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    query(world.cells).subscribe((cells) => {
                      log(cells.length);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __query = (target, predicate) => { const values = Array.isArray(target) ? target.filter((value) => value != null) : target == null ? [] : [target]; return predicate ? values.filter(predicate) : values; };`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: board, state: "idle" }, __querySource(() => __query(world.cells)), (__observed`,
    );
    expect(result.code).not.toContain(`if (Array.isArray(__observed`);
    expect(result.code).toContain(`console.log(__observed`);
    expect(result.code).toContain(`.length);`);
  });

  it("should lower query predicates over collection runtime objects", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    query(world.cells, (cell) => cell.state.goal === 0).subscribe((cells) => {
                      log(cells.length);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __query = (target, predicate) => { const values = Array.isArray(target) ? target.filter((value) => value != null) : target == null ? [] : [target]; return predicate ? values.filter(predicate) : values; };`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: board, state: "idle" }, __querySource(() => __query(world.cells, (cell) =>`,
    );
    expect(result.code).toContain(
      `__readRuntimeObjectStore(cell, "state", "goal", undefined) === 0`,
    );
  });

  it("should lower queryChanges observe sources into membership delta observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            board: {
              children: {
                cells: collection(
                  {
                    state: {
                      goal: 0
                    }
                  },
                  {
                    from: map(range(2), (index) => ({
                      key: "cell-" + index,
                      at: vec3(index, 0, 0)
                    }))
                  }
                )
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    queryChanges(world.cells, (cell) => cell.state.goal === 0).subscribe((change) => {
                      log(change.added.length);
                      log(change.removed.length);
                      log(change.current.length);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __queryChanges = (current, previous) => { const previousKeys = new Set(previous.map((value) => value?.entity ?? value)); const currentKeys = new Set(current.map((value) => value?.entity ?? value)); return { current, added: current.filter((value) => !previousKeys.has(value?.entity ?? value)), removed: previous.filter((value) => !currentKeys.has(value?.entity ?? value)) }; };`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: board, state: "idle" }, __queryChangesSource(() => __query(world.cells, (cell) => __readRuntimeObjectStore(cell, "state", "goal", undefined) === 0)), (__observed`,
    );
    expect(result.code).toContain(`console.log(__observed`);
    expect(result.code).toContain(`.added.length);`);
    expect(result.code).toContain(`.removed.length);`);
    expect(result.code).toContain(`.current.length);`);
  });

  it("should lower overlapChanges observe sources into membership delta observations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            zone: {},
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    overlapChanges(world.zone).subscribe((change) => {
                      log(change.added.length);
                      log(change.removed.length);
                      log(change.current.length);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __queryChanges = (current, previous) => { const previousKeys = new Set(previous.map((value) => value?.entity ?? value)); const currentKeys = new Set(current.map((value) => value?.entity ?? value)); return { current, added: current.filter((value) => !previousKeys.has(value?.entity ?? value)), removed: previous.filter((value) => !currentKeys.has(value?.entity ?? value)) }; };`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __queryChangesSource(() => __overlap(runner, __resolveRuntimeObjectEntity(world.zone), world.zone)), (__observed`,
    );
    expect(result.code).toContain(`console.log(__observed`);
    expect(result.code).toContain(`.added.length);`);
    expect(result.code).toContain(`.removed.length);`);
    expect(result.code).toContain(`.current.length);`);
  });

  it("should lower timer observe sources into one-shot observation-owned subscriptions", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    timer(250).subscribe((elapsed) => {
                      log(elapsed);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __timerSource(250), (__observed`,
    );
    expect(result.code).toContain(`const elapsed = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
  });

  it("should lower interval observe sources into repeating observation-owned subscriptions", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    interval(100).subscribe((tick) => {
                      log(tick);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __intervalSource(100), (__observed`,
    );
    expect(result.code).toContain(`const tick = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
  });

  it("should lower frame observe sources into render-synced observation-owned subscriptions", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    frame().subscribe((tick) => {
                      log(tick.delta);
                      log(tick.elapsed);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __frameSource(), (__observed`,
    );
    expect(result.code).toContain(`const tick = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
    expect(result.code).toContain(`.delta);`);
    expect(result.code).toContain(`.elapsed);`);
  });

  it("should lower tween observe sources and lerp helpers into sampled animation subscriptions", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {}
        };

        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    const tracer = spawn(prefabs.tracer);
                    tween({ duration: 120, ease: "linear" }).subscribe((t) => {
                      moveTo(tracer, lerpVec3(vec3(0, 0, 0), vec3(2, 4, 6), t));
                      log(lerp(0, 10, t));
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __tweenSource({ duration: 120, ease: "linear" }), (__observed`,
    );
    expect(result.code).toContain(`const tracer = (() => { const __spawned =`);
    expect(result.code).toContain(`const t = __observed`);
    expect(result.code).toContain(`new Vector3(`);
    expect(result.code).toContain(`__moveEntityTo(tracer,`);
    expect(result.code).toContain(`console.log((0 + ((10) - (0)) * (__observed`);
  });

  it("should lower from sources and concatMap tween pipelines into sequential sampled subscriptions", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    const segments = [
                      { start: vec3(0, 0, 0), end: vec3(1, 0, 0), durationMs: 50 },
                      { start: vec3(1, 0, 0), end: vec3(1, 1, 0), durationMs: 50 },
                    ];

                    from(segments)
                      .pipe(
                        concatMap((segment) =>
                          tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                            map((t) => lerpVec3(segment.start, segment.end, t)),
                          ),
                        ),
                      )
                      .subscribe((position) => {
                        moveTo(position);
                      });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__fromSource(segments)`);
    expect(result.code).toContain(`__concatMapSource(`);
    expect(result.code).toContain(
      `__tweenSource({ duration: segment.durationMs, ease: "linear" })`,
    );
    expect(result.code).toContain(`__mapSource(`);
    expect(result.code).toContain(`__moveEntityTo(runner,`);
  });

  it("should lower shareLatest on reusable movement streams", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    const movement = from([
                      { start: vec3(0, 0, 0), end: vec3(1, 0, 0), durationMs: 50 },
                    ]).pipe(
                      concatMap((segment) =>
                        tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                          map((t) => lerpVec3(segment.start, segment.end, t)),
                        ),
                      ),
                      shareLatest(),
                    );

                    movement.subscribe((position) => {
                      moveTo(position);
                    });

                    combineLatest(frame(), movement).subscribe((parts) => {
                      moveTo(parts[1]);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const movement = __shareLatestSource(__concatMapSource(`);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, movement,`,
    );
    expect(result.code).toContain(`__combineLatest([__frameSource(), movement])`);
  });

  it("should wrap object literal arrow bodies inside observable map callbacks", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    from([{ start: vec3(0, 0, 0), end: vec3(1, 0, 0), durationMs: 50 }])
                      .pipe(
                        concatMap((segment) =>
                          tween({ duration: segment.durationMs, ease: "linear" }).pipe(
                            map((t) => ({
                              position: lerpVec3(segment.start, segment.end, t),
                              done: t >= 1,
                            })),
                          ),
                        ),
                        shareLatest(),
                      )
                      .subscribe((step) => {
                        moveTo(step.position);
                      });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`=> ({ position: new Vector3(`);
    expect(result.code).not.toContain(`=> { position: new Vector3(`);
  });

  it("should preserve object spread inside observable map callback returns", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    from([{ lane: 1 }])
                      .pipe(
                        map((candidate) => ({
                          ...candidate,
                          laneKey: candidate.lane * 100,
                        })),
                      )
                      .subscribe((candidate) => {
                        log(candidate.laneKey);
                      });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`=> ({ ...candidate, laneKey: candidate.lane * 100 })`);
  });

  it("should lower fromEvent(...) observe sources into raw input event observers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    fromEvent("pointerdown").subscribe((event) => {
                      log(event.pressed);
                    });
                    fromEvent("pointermove").subscribe((event) => {
                      log(event.moved);
                    });
                    fromEvent("keydown").subscribe((event) => {
                      log(event.key);
                      log(event.code);
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { attachPointerInput } from "@7play/three-runtime/runtime/pointer-input";`,
    );
    expect(result.code).toContain(
      `import { attachKeyboardInput } from "@7play/three-runtime/runtime/keyboard-input";`,
    );
    expect(result.code).toContain(`attachPointerInput(__runtime);`);
    expect(result.code).toContain(`attachKeyboardInput(__runtime);`);
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __fromEventSource("pointerdown"), (__observed`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __fromEventSource("pointermove"), (__observed`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __fromEventSource("keydown"), (__observed`,
    );
  });

  it("should lower composed subscriptions through the rxjs-backed composition helpers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            ready: false
          },
          fsm: {
            initial: "idle",
            states: {
              idle: {}
            },
            onEnter: {
              idle(self, world) {
                combineLatest(
                  self.state.ready.pipe(distinctUntilChanged()),
                  fromEvent("pointermove").pipe(debounceTime(200)),
                  interval(1000)
                )
                  .pipe(
                    filter((value) => value[0]),
                    map((value) => value),
                  )
                  .subscribe((value) => {
                    log(value);
                  });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`runtimeCombineLatest as __runtimeCombineLatestHelper`);
    expect(result.code).toContain(`runtimeDebounceTime as __runtimeDebounceTimeHelper`);
    expect(result.code).toContain(
      `runtimeDistinctUntilChanged as __runtimeDistinctUntilChangedHelper`,
    );
    expect(result.code).toContain(`runtimeFilterSource as __runtimeFilterSourceHelper`);
    expect(result.code).toContain(`runtimeMapSource as __runtimeMapSourceHelper`);
    expect(result.code).toContain(
      `const __combineLatest = (sources) => __runtimeCombineLatestHelper(sources);`,
    );
    expect(result.code).toContain(
      `const __debounceTime = (source$, delayMs) => __runtimeDebounceTimeHelper(source$, delayMs);`,
    );
    expect(result.code).toContain(
      `const __distinctUntilChanged = (source$) => __runtimeDistinctUntilChangedHelper(source$);`,
    );
    expect(result.code).toContain(
      `const __filterSource = (source$, predicate) => __runtimeFilterSourceHelper(source$, predicate);`,
    );
    expect(result.code).toContain(
      `const __mapSource = (source$, project) => __runtimeMapSourceHelper(source$, project);`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: root, state: "idle" }, __mapSource(__filterSource(__combineLatest([__distinctUntilChanged(__stateSource("root_state", "ready", root, undefined)), __debounceTime(__fromEventSource("pointermove"), 200), __intervalSource(1000)]), (value) => value[0]), (value) => value), (__observed`,
    );
  });

  it("should lower hitsPointer helper calls inside fromEvent callbacks", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            button: {
              components: {
                raycastable: {}
              }
            },
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    fromEvent("pointerdown").subscribe((event) => {
                      if (hitsPointer(world.button)) {
                        log(event.type);
                      }
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`pointerHitsRuntimeEntity as __pointerHitsRuntimeEntityHelper`);
    expect(result.code).toContain(
      `const __hitsPointer = (entity) => __pointerHitsRuntimeEntityHelper(__runtime, entity);`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "state", entity: runner, state: "idle" }, __fromEventSource("pointerdown"), (__observed`,
    );
    expect(result.code).toContain(
      `if (__hitsPointer(__resolveRuntimeObjectEntity(world.button))) {`,
    );
  });

  it("should lower onStart observe sources into entity and world observation scopes", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onStart: {
            boot(self, world) {
              fromEvent("keydown").subscribe((event) => {
                log(event.key);
              });
            }
          },
          children: {
            runner: {
              onStart: {
                attach(self, world) {
                  fromEvent("pointerdown").subscribe((event) => {
                    log(event.type);
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "world", key: "root" }, __fromEventSource("keydown"), (__observed`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: runner }, __fromEventSource("pointerdown"), (__observed`,
    );
  });

  it("should defer sibling onStart setup until later named entities exist", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            early: {
              onStart: {
                attach(self, world) {
                  currentState(world.later).subscribe((value) => {
                    log(value);
                  });
                }
              }
            },
            later: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const __pendingSetups = [];`);
    expect(result.code).toContain(`const early = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`const later = __createRuntimeEntity(new Group(), root);`);
    expect(result.code).toContain(`__pendingSetups.push(() => {`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: early }, __currentStateSource(__resolveRuntimeObjectEntity(world.later)), (__observed`,
    );
    expect(result.code).toContain(`for (const __setup of __pendingSetups) {`);
    expect(
      result.code.indexOf(`const later = __createRuntimeEntity(new Group(), root);`),
    ).toBeLessThan(result.code.indexOf(`for (const __setup of __pendingSetups) {`));
  });

  it("should reject removed animate helper calls", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {}
        };

        const root = {
          onUpdate: {
            shoot(self, world) {
              const hits = raycast({
                origin: vec3(0, 0, 0),
                direction: vec3(1, 0, 0)
              });
              const hit = hits[0];
              const tracer = spawn(prefabs.tracer);
              claimEntity(hit.target);
              animate(tracer, moveTo(hit.point), { duration: 75 });
              destroy(hit.target);
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      `root.onUpdate.shoot uses unsupported helper "animate".`,
    );
  });

  it("should keep bare spawn helper statements inside reactive callbacks", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {
            state: {
              startX: 0
            },
            components: {
              pos: { pos: vec3(0, 0, 0) }
            }
          }
        };

        const root = {
          children: {
            runner: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {}
                },
                onEnter: {
                  idle(self, world) {
                    interval(90).subscribe((_tick) => {
                      spawn(prefabs.tracer, {
                        state: { startX: 7 },
                        pos: { pos: vec3(1, 2, 3) }
                      });
                    });
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`(() => { const __spawned = __renderTemplate_prefab_tracer(`);
    expect(result.code).toContain(
      `____renderTemplate_prefab_tracerRoot_state.startX[__spawned] = 7;`,
    );
    expect(result.code).toContain(`Position.x[__spawned] = 1;`);
    expect(result.code).toContain(`Position.y[__spawned] = 2;`);
    expect(result.code).toContain(`Position.z[__spawned] = 3;`);
    expect(result.code).not.toContain(`__spawned_state`);
  });

  it("should lower activate and deactivate helper calls into runtime activation helpers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              onUpdate: {
                toggle(self, world) {
                  deactivate(self);
                  activate(world.worker);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __activateEntity = (entity) => { if (entity != null) __activateRuntimeEntityHelper(__runtime, entity); };`,
    );
    expect(result.code).toContain(
      `const __deactivateEntity = (entity) => { if (entity != null) __deactivateRuntimeEntityHelper(__runtime, entity); };`,
    );
    expect(result.code).toContain(`__deactivateEntity(worker);`);
    expect(result.code).toContain(`__activateEntity(__resolveRuntimeObjectEntity(world.worker));`);
  });

  it("should lower entity state machines and state helpers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "moving"
                  },
                  moving: {
                    STOP: "idle"
                  }
                },
                onEnter: {
                  moving(self, world) {
                    moveBy(vec3(1, 0, 0));
                  }
                },
                onUpdate: {
                  moving(self, world) {
                    rotateTo(90);
                  }
                }
              },
              onUpdate: {
                tick(self, world) {
                  if (matchesState(self, "idle")) {
                    transition("START");
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { attachRuntimeEntityStateMachine as __attachRuntimeEntityStateMachineHelper, enqueueRuntimeEntityStateEvent as __enqueueRuntimeEntityStateEventHelper, matchesRuntimeEntityState as __matchesRuntimeEntityStateHelper, registerRuntimeEntityStateLifecycle as __registerRuntimeEntityStateLifecycleHelper, registerRuntimeStateMachine as __registerRuntimeStateMachineHelper, resolveRuntimeEntityState as __resolveRuntimeEntityStateHelper, sendRuntimeEntityStateEvent as __sendRuntimeEntityStateEventHelper } from "@7play/three-runtime/runtime/fsm/entity";`,
    );
    expect(result.code).toContain(
      `const __registerStateMachine = (definition) => __registerRuntimeStateMachineHelper(world, definition);`,
    );
    expect(result.code).toContain(
      `const __registerEntityStateLifecycle = (entity, hooks) => __registerRuntimeEntityStateLifecycleHelper(world, entity, hooks);`,
    );
    expect(result.code).toContain(
      `__attachEntityStateMachine(worker, __registerStateMachine({ initial: "idle", states: { idle: { START: "moving" }, moving: { STOP: "idle" } } }), __workerRef.fsm.context);`,
    );
    expect(result.code).toContain(`__registerEntityStateLifecycle(worker, {`);
    expect(result.code).toContain(`if (__transition.to === "moving") {`);
    expect(result.code).toContain(`__moveEntityBy(worker, 1, 0, 0);`);
    expect(result.code).toContain(`if (__matchesState(worker, "moving")) {`);
    expect(result.code).toContain(`__rotateEntityTo(worker, 0, 90, 0);`);
    expect(result.code).toContain(`if (__matchesState(worker, "idle")) {`);
    expect(result.code).toContain(`__transitionState(worker, "START");`);
  });

  it("should lower transition payloads onto the current entity FSM", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              fsm: {
                initial: "idle",
                context: {
                  nextGoal: 0
                },
                states: {
                  idle: {
                    START: "moving"
                  },
                  moving: {}
                }
              },
              onUpdate: {
                tick(self, world) {
                  transition("START", { nextGoal: 2 });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__transitionState(worker, "START", { nextGoal: 2 });`);
  });

  it("should lower sendStateSync onto immediate cross-entity FSM dispatch", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              fsm: {
                initial: "idle",
                context: {
                  nextGoal: 0
                },
                states: {
                  idle: {
                    START: "moving"
                  },
                  moving: {}
                }
              }
            },
            controller: {
              onUpdate: {
                tick(self, world) {
                  sendStateSync(world.worker, "START", { nextGoal: 2 });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __sendStateSync = (entity, event, payload) => __sendRuntimeEntityStateEventHelper(world, entity, event, payload);`,
    );
    expect(result.code).toContain(
      `__sendStateSync(__resolveRuntimeObjectEntity(world.worker), "START", { nextGoal: 2 });`,
    );
  });

  it("should lower named sprite resources through a shared sprite manifest", () => {
    const result = compileSevenPlayTs(
      `
        const sprites = {
          pixelCell: "./pixel-cell.png"
        };

        const root = {
          children: {
            tile: {
              components: {
                sprite: {
                  source: pixelCell
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const __spriteUrls = {`);
    expect(result.code).toContain(`pixelCell: "./pixel-cell.png"`);
    expect(result.code).toContain(
      `import { Sprite, SpriteSequence } from "@7play/three-runtime/runtime/components/render";`,
    );
    expect(result.code).toContain(
      `import { attachSpriteRender } from "@7play/three-runtime/runtime/sprite-render";`,
    );
    expect(result.code).toContain(`attachSpriteRender(__runtime);`);
    expect(result.code).toContain(
      `Sprite.source[tile] = __internRuntimeString(world, __spriteUrls.pixelCell);`,
    );
    expect(result.code).toContain(`Sprite.align[tile] = -1;`);
  });

  it("should lower explicit sprite alignment modes", () => {
    const result = compileSevenPlayTs(
      `
        const sprites = {
          panel: "./panel.png"
        };

        const root = {
          children: {
            tile: {
              components: {
                sprite: {
                  source: panel,
                  align: "vertical"
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `Sprite.align[tile] = (("vertical") === "ground" ? 0 : (("vertical") === "vertical" ? 1 : -1));`,
    );
  });

  it("should lower raycast helpers against raycastable repeated-render targets", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          token: {
            components: {
              raycastable: {}
            }
          }
        };

        const root = {
          children: {
            board: {
              state: {
                cells: [{ pos: vec3(0, 0, 0) }]
              },
              onUpdate: {
                renderCells(self, world) {
                  const cells = self.state.cells;
                  const cellIndexes = [0];
                  for (const cellIndex of cellIndexes) {
                    const cell = cells[cellIndex];
                    render(token, {
                      pos: { pos: cell.pos }
                    });
                  }
                },
                aim(self, world) {
                  const hits = raycast({
                    origin: vec3(1, 0, 0),
                    direction: vec3(-1, 0, 0),
                  });
                  if (hits.length > 0) {
                    const firstHit = hits[0];
                    log(firstHit.itemIndex);
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { Position, Rotation, Raycastable, RuntimeFlags, Scale, Transform, Updatable } from "@7play/three-runtime/runtime/components/core";`,
    );
    expect(result.code).toContain(
      `import { raycastRuntimeEntities as __raycastRuntimeEntitiesHelper } from "@7play/three-runtime/runtime/spatial";`,
    );
    expect(result.code).toContain(
      `const __raycast = (query) => __raycastRuntimeEntitiesHelper(__runtime, query);`,
    );
    expect(result.code).toContain(`addComponent(world, Raycastable, __renderRoot);`);
    expect(result.code).toContain(
      `const hits = __raycast({ origin: new Vector3(1, 0, 0), direction: new Vector3(-1, 0, 0) });`,
    );
    expect(result.code).toContain(`const firstHit = hits[0];`);
    expect(result.code).toContain(`log(firstHit.itemIndex);`);
  });

  it("should lower range-driven collection mappers into persistent entity-backed world lookups", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          cell: {
            state: {
              goal: 0,
              tint: "#ffffff"
            },
            components: {
              raycastable: {}
            }
          }
        };

        const root = {
          children: {
            board: {
              children: {
                cells: collection(prefabs.cell, {
                  from: map(range(2), (_item, index) => {
                    const goal = index + 1;
                    return {
                      pos: vec3(index, 0, 0),
                      goal,
                      tint: goal === 1 ? "#ff0000" : "#00ff00",
                    };
                  })
                })
              },
              onUpdate: {
                updateBoard(self, world) {
                  world.cells[0].state.goal = 3;
                  const goal = world.cells[0].state.goal;
                  const tint = world.cells[0].state.tint;
                  log(goal, tint);
                  deactivate(world.cells[0]);
                  destroy(world.cells[1]);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.board.onUpdate.updateBoard cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
    expect(result.code).toContain(
      `__deactivateEntity(__resolveRuntimeObjectEntity(world.cells[0]));`,
    );
    expect(result.code).toContain(
      `__queueDestroyEntity(__resolveRuntimeObjectEntity(world.cells[1]));`,
    );
  });

  it("should isolate authored system scopes inside one generated entity update", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            rack: {
              onUpdate: {
                first(self, world) {
                  const plates = [1, 2, 3];
                  const activePlateByPropId = [0, 1, 2];
                  const plateIndexes = range(3);
                  log(plates, activePlateByPropId, plateIndexes);
                },
                second(self, world) {
                  const plates = [4, 5, 6];
                  const activePlateByPropId = [2, 1, 0];
                  const plateIndexes = range(3);
                  log(plates, activePlateByPropId, plateIndexes);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__setEntityUpdate(rack, () => {`);
    expect(result.code).toContain(`{\n    const plates = [1, 2, 3];`);
    expect(result.code).toContain(`{\n    const plates = [4, 5, 6];`);
    expect(result.code).toContain(`const activePlateByPropId = [0, 1, 2];`);
    expect(result.code).toContain(`const activePlateByPropId = [2, 1, 0];`);
  });

  it("should use collection store bindings for string-backed component expressions", () => {
    const result = compileSevenPlayTs(
      `
        const models = {
          orb: "./orb.glb"
        };

        const prefabs = {
          cell: {
            state: {
              tint: "#ffffff"
            },
            components: {
              model: { model: orb },
              tint: { color: self.state.tint }
            }
          }
        };

        const root = {
          children: {
            board: {
              children: {
                cells: collection(prefabs.cell, {
                  from: map(range(1), (_item, index) => ({
                    pos: vec3(index, 0, 0),
                    tint: "#ff0000",
                  }))
                })
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const cells_item_state_strings = createStoreComponent({ tint: "ui32" });`,
    );
    expect(result.code).toContain(
      `Tint.color[__cellsItem] = __internRuntimeString(world, __resolveRuntimeString(world, cells_item_state_strings.tint[__cellsItem]));`,
    );
    expect(result.code).not.toContain(`__cellsItem_state_strings.tint[__cellsItem]`);
  });

  it("should generate overlap change observers from onStart setup systems", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                active: false
              },
              onStart: {
                watch(self, world) {
                  overlapChanges(zone).subscribe((change) => {
                    if (change.added.length > 0) {
                      log("enter");
                      self.state.active = true;
                    }
                    if (change.removed.length > 0) {
                      log("exit");
                      self.state.active = false;
                    }
                  });
                }
              }
            },
            zone: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { attachOverlap } from "@7play/three-runtime/runtime/overlap";`,
    );
    expect(result.code).toContain(`attachOverlap(__runtime);`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: runner }, __queryChangesSource(() => __overlap(runner, zone, zone)),`,
    );
    expect(result.code).toContain(`if (__observed0.added.length > 0) {`);
    expect(result.code).toContain(`if (__observed0.removed.length > 0) {`);
    expect(result.code).toContain(`console.log("enter");`);
    expect(result.code).toContain(`console.log("exit");`);
    expect(result.code).toContain(`runner_state.active[runner] = true;`);
    expect(result.code).toContain(`runner_state.active[runner] = false;`);
  });

  it("should not emit overlap lifecycle flag optimizations", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                active: false
              },
              onStart: {
                watch(self, world) {
                  overlapChanges(zone).subscribe((change) => {
                    if (change.added.length > 0) {
                      self.state.active = true;
                    }
                    if (change.removed.length > 0) {
                      self.state.active = false;
                    }
                  });
                }
              }
            },
            zone: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`OverlapLifecycle`);
    expect(result.code).not.toContain(`__registerOverlapBooleanFlag`);
    expect(result.code).toContain(`__observeSource({ kind: "entity", entity: runner }`);
  });

  it("should emit overlap snapshot helpers from native helper calls", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            source: {
              onUpdate: {
                watch(self, world) {
                  const hits = overlap(worker);
                  if (hits.length > 0) {
                    moveBy(vec3(1, 0, 0));
                  }
                }
              }
            },
            worker: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __overlap = (entity, target, value) => __isOverlapping(entity, target) ? [value] : [];`,
    );
    expect(result.code).toContain(`const hits = __overlap(source, worker, worker);`);
    expect(result.code).toContain(`__moveEntityBy(source, 1, 0, 0);`);
  });

  it("should keep guarded overlap logic inside overlap change observers", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            runner: {
              state: {
                active: false
              },
              onStart: {
                watch(self, world) {
                  overlapChanges(zone).subscribe((change) => {
                    if (change.added.length > 0) {
                      if (world.zone.state.open) {
                        self.state.active = true;
                      }
                    }
                    if (change.removed.length > 0) {
                      self.state.active = false;
                    }
                  });
                }
              }
            },
            zone: {
              state: {
                open: true
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`__registerOverlapBooleanFlag`);
    expect(result.code).toContain(
      `if (__readRuntimeObjectStore(world.zone, "state", "open", false)) {`,
    );
    expect(result.code).toContain(`__observeSource({ kind: "entity", entity: runner }`);
  });

  it("should reuse canonical drag and joystick state stores when configured", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                dragging: false,
                moving: true
              },
              components: {
                draggable: {
                  dragging: self.state.dragging
                },
                joystick: {
                  speed: 2,
                  moving: self.state.moving
                }
              },
              onUpdate: {
                tick(self, world) {
                  if (self.state.dragging) {
                    self.state.moving = false;
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`dragging: "ui8"`);
    expect(result.code).not.toContain(`moving: "ui8"`);
    expect(result.code).toContain(`DragState.active[token] = false;`);
    expect(result.code).toContain(`JoystickState.active[token] = true;`);
    expect(result.code).toContain(`if (DragState.active[token]) {`);
    expect(result.code).toContain(`JoystickState.active[token] = false;`);
  });

  it("should support explicit drag state observation with followPointer in onStart", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                dragging: false,
                dropped: false
              },
              components: {
                draggable: {
                  dragging: self.state.dragging,
                  followPointer: true
                }
              },
              onStart: {
                attach(self, world) {
                  self.state.dragging.subscribe((dragging) => {
                    if (!dragging) {
                      self.state.dropped = true;
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`const token_state = createStoreComponent({ dragging: "ui8"`);
    expect(result.code).toContain(`DragState.active[token] = false;`);
    expect(result.code).toContain(`if (true) { addComponent(world, DragFollowPointer, token); }`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: token }, __stateSource("DragState.active", "dragging", token, undefined), (__observed`,
    );
    expect(result.code).not.toContain(`__registerDragHandlers(token, {`);
    expect(result.code).toContain(`token_state.dropped[token] = true;`);
  });

  it("should keep collection-item drag state subscriptions bound to the item entity", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          prop: {
            state: {
              dragging: false,
              dropped: false
            },
            components: {
              draggable: {
                dragging: self.state.dragging,
                followPointer: true
              }
            },
            fsm: {
              initial: "idle",
              states: {
                idle: {
                  START_DRAG: "dragging"
                },
                dragging: {
                  STOP_DRAG: "idle"
                }
              }
            },
            onStart: {
              attach(self, world) {
                self.state.dragging.subscribe((dragging) => {
                  if (dragging) {
                    transition("START_DRAG");
                  } else if (matchesState(self, "dragging")) {
                    transition("STOP_DRAG");
                  }
                });
              }
            }
          }
        };

        const root = {
          children: {
            props: collection(prefabs.prop, { from: range(2) })
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: __propsItem }, __stateSource("DragState.active", "dragging", __propsItem, undefined),`,
    );
    expect(result.code).toContain(`__transitionState(__propsItem, "START_DRAG");`);
    expect(result.code).toContain(`__transitionState(__propsItem, "STOP_DRAG");`);
    expect(result.code).not.toContain(`__transitionState(props_item, "START_DRAG");`);
    expect(result.code).not.toContain(`__transitionState(props_item, "STOP_DRAG");`);
  });

  it("should expose self.parent as a structural runtime object in nested children", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            panel: {
              state: {
                stock: 3
              },
              fsm: {
                initial: "idle",
                states: {
                  idle: {
                    START: "active"
                  },
                  active: {}
                }
              },
              children: {
                label: {
                  onStart: {
                    watch(self, world) {
                      self.parent.state.stock.subscribe((stock) => {
                        setText(stock);
                      });
                      currentState(self.parent).subscribe((state) => {
                        log(state);
                      });
                    }
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __panelRef = { entity: panel, parent: __rootRef, state: {}, components: {}, fsm: { context: __panelFsmContext } };`,
    );
    expect(result.code).toContain(
      `const __labelRef = { entity: label, parent: __panelRef, state: {}, components: {}, fsm: { context: __labelFsmContext } };`,
    );
    expect(result.code).toContain(
      `__stateSource("panel_state", "stock", __resolveRuntimeObjectEntity(__labelRef.parent), undefined)`,
    );
    expect(result.code).toContain(
      `__currentStateSource(__resolveRuntimeObjectEntity(__labelRef.parent))`,
    );
  });

  it("should include pointer helpers when hitsPointer is used inside a drag-state subscription callback", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            dropZone: {},
            token: {
              state: {
                dragging: false
              },
              components: {
                draggable: {
                  dragging: self.state.dragging,
                  followPointer: true
                }
              },
              onStart: {
                attach(self, world) {
                  self.state.dragging.subscribe((dragging) => {
                    if (!dragging && hitsPointer(world.dropZone)) {
                      log("released over zone");
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { attachPointerInput } from "@7play/three-runtime/runtime/pointer-input";`,
    );
    expect(result.code).toContain(`pointerHitsRuntimeEntity as __pointerHitsRuntimeEntityHelper`);
    expect(result.code).toContain(
      `const __hitsPointer = (entity) => __pointerHitsRuntimeEntityHelper(__runtime, entity);`,
    );
    expect(result.code).toContain(`if (!__observed`);
    expect(result.code).toContain(`__hitsPointer(__resolveRuntimeObjectEntity(world.dropZone))`);
  });

  it("should support raw input driven drag intent with followPointer in onStart", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                dragging: false,
                dropped: false
              },
              components: {
                draggable: {
                  dragging: self.state.dragging,
                  followPointer: true
                }
              },
              onStart: {
                attach(self, world) {
                  fromEvent("pointerdown").subscribe((_event) => {
                    if (hitsPointer(self)) {
                      self.state.dragging = true;
                    }
                  });

                  fromEvent("pointerup").subscribe((_event) => {
                    if (self.state.dragging) {
                      self.state.dragging = false;
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`DragState.active[token] = false;`);
    expect(result.code).toContain(`if (true) { addComponent(world, DragFollowPointer, token); }`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: token }, __fromEventSource("pointerdown"), (`,
    );
    expect(result.code).toContain(`if (__hitsPointer(token)) {`);
    expect(result.code).toContain(`const __prev = DragState.active[token];`);
    expect(result.code).toContain(
      `__commitStateWrite("DragState.active", "dragging", token, __prev, DragState.active[token]);`,
    );
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: token }, __fromEventSource("pointerup"), (`,
    );
    expect(result.code).not.toContain(`__registerDragHandlers(token, {`);
  });

  it("should keep dynamic motion in update handlers and only lower static motion into ECS motion stores", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                speed: 2
              },
              onUpdate: {
                tick(self, world) {
                  moveBy(vec3(self.state.speed, 0, 0));
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`addComponent(world, LinearMotion, token);`);
    expect(result.code).toContain(`addComponent(world, Updatable, token);`);
    expect(result.code).toContain(`__moveEntityBy(token, token_state.speed[token], 0, 0);`);
  });

  it("should lower dt-scaled motion into velocity components", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              onUpdate: {
                tick(self, world) {
                  moveBy(vec3(dt * 2, 0, 0));
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`addComponent(world, LinearVelocity, token);`);
    expect(result.code).toContain(`LinearVelocity.x[token] = 2;`);
    expect(result.code).toContain(`LinearVelocity.y[token] = 0;`);
    expect(result.code).toContain(`LinearVelocity.z[token] = 0;`);
    expect(result.code).not.toContain(`Position.x[token] += __runtime.world.time.delta * 2;`);
  });

  it("should generate scalar rotateBy calls on the rotation y axis for world3d", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            collectible: {
              onUpdate: {
                tick(self, world) {
                  rotateBy(45);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`addComponent(world, AngularMotion, collectible);`);
    expect(result.code).toContain(`AngularMotion.x[collectible] = 0;`);
    expect(result.code).toContain(`AngularMotion.y[collectible] = 45;`);
    expect(result.code).toContain(`AngularMotion.z[collectible] = 0;`);
    expect(result.code).not.toContain(`45.x`);
    expect(result.code).not.toContain(`45.y`);
    expect(result.code).not.toContain(`45.z`);
  });

  it("should generate scalar rotateTo calls on the rotation y axis for world3d", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            collectible: {
              onUpdate: {
                tick(self, world) {
                  rotateTo(90);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__rotateEntityTo(collectible, 0, 90, 0);`);
  });

  it("should generate scalar rotateTo calls on the rotation z axis for board2d", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          space: "board2d"
        };

        const root = {
          children: {
            collectible: {
              onUpdate: {
                tick(self, world) {
                  rotateTo(90);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__rotateEntityTo(collectible, 0, 0, 90);`);
  });

  it("should preserve native for and for-of control flow in generated system bodies", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            tick(self, world) {
              const items = [1, 2, 3];
              const limit = 2;
              for (const item of items) {
                log(item);
              }

              for (const i = 0; i < limit; ) {
                log(i);
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const items = [1, 2, 3];`);
    expect(result.code).toContain(`for (const item of items) {`);
    expect(result.code).toContain(`console.log(item);`);
    expect(result.code).toContain(`const limit = 2;`);
    expect(result.code).toContain(`for (const i = 0; i < limit; ) {`);
    expect(result.code).toContain(`console.log(i);`);
  });

  it("should compile render calls inside native loops through repeated-render runtime helpers", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          boardPixel: {
            components: {
              tint: {
                color: "blue"
              }
            }
          }
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              const slots = [vec3(0, 0, 0), vec3(1, 0, 0)];
              for (const slot of slots) {
                render(boardPixel, {
                  pos: {
                    pos: slot
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { beginRepeatedRenderFrame as __beginRepeatedRenderFrameHelper, endRepeatedRenderFrame as __endRepeatedRenderFrameHelper, reconcileRepeatedEntity as __reconcileRepeatedEntityHelper } from "@7play/three-runtime/runtime/repeated-render";`,
    );
    expect(result.code).toContain(
      `const __reconcileRepeatedEntity = (entity, key, templateKey, createEntity, updateEntity) => __reconcileRepeatedEntityHelper(__runtime, entity, key, templateKey, createEntity, updateEntity);`,
    );
    expect(result.code).toContain(
      `const __renderTemplate_prefab_boardPixel = (__renderParent) => {`,
    );
    expect(result.code).toContain(`for (const slot of slots) {`);
    expect(result.code).toContain(
      `__reconcileRepeatedEntity(root, ["__render:render_0", String(slot)].join(":"), "prefab:boardPixel",`,
    );
  });

  it("should generate camera follow and bounds from runtime config", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          background: "black",
          space: "world3d",
          camera: {
            target: "worker",
            minX: -4,
            maxX: 6,
            minZ: -3,
            maxZ: 3
          }
        };

        const root = {
          children: {
            worker: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "black", space: "world3d" });`,
    );
    expect(result.code).toContain(`CameraFollow.target[__cameraEntity] = worker;`);
    expect(result.code).toContain(`CameraBounds.enabled[__cameraEntity] = 1;`);
    expect(result.code).toContain(`CameraBounds.minX[__cameraEntity] = -4;`);
    expect(result.code).toContain(`CameraBounds.maxX[__cameraEntity] = 6;`);
    expect(result.code).toContain(`CameraBounds.minZ[__cameraEntity] = -3;`);
    expect(result.code).toContain(`CameraBounds.maxZ[__cameraEntity] = 3;`);
  });

  it("should generate spatial profile runtime config", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          background: "black",
          space: "board2d"
        };

        const root = {};
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "black", space: "board2d" });`,
    );
  });

  it("should project vec2 through the board2d gameplay plane", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          space: "board2d"
        };

        const root = {
          components: {
            pos: {
              pos: vec2(3, 4)
            }
          },
          onUpdate: {
            move(self, world) {
              moveBy(vec2(1, 2));
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`Position.x[root] = 3;`);
    expect(result.code).toContain(`Position.y[root] = 4;`);
    expect(result.code).toContain(`Position.z[root] = 0;`);
    expect(result.code).toContain(`LinearMotion.x[root] = 1;`);
    expect(result.code).toContain(`LinearMotion.y[root] = 2;`);
    expect(result.code).toContain(`LinearMotion.z[root] = 0;`);
  });

  it("should project vec2 through the side2d gameplay plane", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          space: "side2d"
        };

        const root = {
          components: {
            pos: {
              pos: vec2(3, 4)
            }
          },
          onUpdate: {
            move(self, world) {
              moveBy(vec2(1, 2));
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`Position.x[root] = 3;`);
    expect(result.code).toContain(`Position.y[root] = 4;`);
    expect(result.code).toContain(`Position.z[root] = 0;`);
    expect(result.code).toContain(`LinearMotion.x[root] = 1;`);
    expect(result.code).toContain(`LinearMotion.y[root] = 2;`);
    expect(result.code).toContain(`LinearMotion.z[root] = 0;`);
  });

  it("should generate debug runtime options and entity names", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          debug: {
            inspector: true,
            overlaps: true,
            overlapsVerbose: true
          }
        };

        const root = {
          children: {
            worker: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "black", space: "world3d", debug: { overlaps: true, overlapsVerbose: true, inspector: true } });`,
    );
    expect(result.code).toContain(
      `const __setDebugEntityName = (entity, name) => { world.metadata.entityNames[entity] = name; };`,
    );
    expect(result.code).toContain(`__setDebugEntityName(worker, "worker");`);
  });

  it("should generate hud runtime options in the runtime config", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          hud: {
            joystick: {
              base: "./joy-base.png",
              thumb: "./joy-thumb.png",
              size: 128
            },
            tutorial: {
              sprite: "./swipe-sheet.png",
              frameWidth: 220,
              frameHeight: 180,
              speed: 6,
              delay: 1.5
            }
          }
        };

        const root = {};
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const __runtime = createCoreRuntime({ background: "black", space: "world3d", hud: { joystick: { baseSrc: "./joy-base.png", thumbSrc: "./joy-thumb.png", size: 128 }, tutorial: { spriteSrc: "./swipe-sheet.png", frameWidth: 220, frameHeight: 180, speed: 6, delay: 1.5 } } });`,
    );
    expect(result.code).toContain(
      `import { Anchor, Follow, Overlay, Size, Space, Text } from "@7play/three-runtime/runtime/components/overlay";`,
    );
    expect(result.code).toContain(
      `import { Sprite, SpriteSequence } from "@7play/three-runtime/runtime/components/render";`,
    );
    expect(result.code).toContain(
      `import { attachOverlay } from "@7play/three-runtime/runtime/overlay-space";`,
    );
    expect(result.code).toContain(`attachOverlay(__runtime);`);
  });

  it("should generate joystick hud screen-space entities", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            player: {
              components: {
                joystick: {
                  speed: 1
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { Anchor, Follow, Overlay, Size, Space, Text } from "@7play/three-runtime/runtime/components/overlay";`,
    );
    expect(result.code).toContain(
      `import { Sprite, SpriteSequence } from "@7play/three-runtime/runtime/components/render";`,
    );
    expect(result.code).toContain(
      `import { createDefaultJoystickBaseSprite, createDefaultJoystickThumbSprite, createDefaultTutorialSpriteSheet, DEFAULT_JOYSTICK_SIZE, DEFAULT_TUTORIAL_FPS, DEFAULT_TUTORIAL_FRAME_HEIGHT, DEFAULT_TUTORIAL_FRAME_WIDTH } from "@7play/three-runtime/runtime/default-hud";`,
    );
    expect(result.code).toContain(`attachOverlay(__runtime);`);
    expect(result.code).toContain(
      `const __joystick_size_player = world.assets.hud?.joystick?.size ?? DEFAULT_JOYSTICK_SIZE;`,
    );
    expect(result.code).toContain(
      `const __joystick_pad_player = __createRuntimeEntity(new Group());`,
    );
    expect(result.code).toContain(`addComponent(world, Space, __joystick_pad_player);`);
    expect(result.code).toContain(
      `Sprite.source[__joystick_base_player] = __internRuntimeString(world, world.assets.hud?.joystick?.baseSrc ?? createDefaultJoystickBaseSprite());`,
    );
    expect(result.code).toContain(
      `Sprite.source[__joystick_thumb_player] = __internRuntimeString(world, world.assets.hud?.joystick?.thumbSrc ?? createDefaultJoystickThumbSprite());`,
    );
    expect(result.code).toContain(`__setEntityUpdate(__joystick_pad_player, () => {`);
  });

  it("should generate tutorial hud screen-space entities", () => {
    const result = compileSevenPlayTs(
      `
        const tutorials = [
          {
            name: "swipe",
            target: "player",
            sprite: "./swipe-sheet.png",
            frameWidth: 220,
            frameHeight: 180,
            speed: 6,
            initialDelay: 1.5,
            repeatDelay: 0.75
          }
        ];

        const root = {
          children: {
            player: {}
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { createDefaultJoystickBaseSprite, createDefaultJoystickThumbSprite, createDefaultTutorialSpriteSheet, DEFAULT_JOYSTICK_SIZE, DEFAULT_TUTORIAL_FPS, DEFAULT_TUTORIAL_FRAME_HEIGHT, DEFAULT_TUTORIAL_FRAME_WIDTH } from "@7play/three-runtime/runtime/default-hud";`,
    );
    expect(result.code).toContain(`attachOverlay(__runtime);`);
    expect(result.code).toContain(`const __tutorial_swipe = __createRuntimeEntity(new Group());`);
    expect(result.code).toContain(`addComponent(world, Space, __tutorial_swipe);`);
    expect(result.code).toContain(
      `Sprite.source[__tutorial_swipe] = __internRuntimeString(world, "./swipe-sheet.png");`,
    );
    expect(result.code).toContain(`Sprite.frameWidth[__tutorial_swipe] = 220;`);
    expect(result.code).toContain(`Sprite.frameHeight[__tutorial_swipe] = 180;`);
    expect(result.code).toContain(`Sprite.fps[__tutorial_swipe] = 6;`);
    expect(result.code).toContain(`const __tutorial_swipe_world = new Vector3();`);
    expect(result.code).toContain(`const __tutorial_swipe_projected = new Vector3();`);
    expect(result.code).toContain(
      `const __tutorial_swipe_object = world.registry.getObject3D(player);`,
    );
    expect(result.code).toContain(
      `__tutorial_swipe_object.getWorldPosition(__tutorial_swipe_world);`,
    );
    expect(result.code).toContain(
      `__tutorial_swipe_projected.copy(__tutorial_swipe_world).project(__runtime.camera);`,
    );
    expect(result.code).toContain(
      `let __tutorial_swipe_hasShown = __tutorial_swipe_initialVisible && 1.5 <= 0;`,
    );
    expect(result.code).toContain(`const __delay = __tutorial_swipe_hasShown ? 0.75 : 1.5;`);
  });

  it("should lower sprite frame sequences into sprite object stores", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            belt: {
              components: {
                sprite: {
                  sources: ["./belt-0.png", "./belt-1.png", "./belt-2.png"],
                  fps: 10
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { Sprite, SpriteSequence } from "@7play/three-runtime/runtime/components/render";`,
    );
    expect(result.code).toContain(`addComponent(world, Sprite, belt);`);
    expect(result.code).toContain(
      `SpriteSequence.sources[belt] = ["./belt-0.png", "./belt-1.png", "./belt-2.png"];`,
    );
    expect(result.code).toContain(`Sprite.source[belt] = 0;`);
    expect(result.code).toContain(`Sprite.fps[belt] = 10;`);
  });

  it("should hoist local state storage for rendered prefab templates", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          woodBundle: {
            state: {
              stock: 2,
              label: "wood"
            }
          }
        };

        const root = {
          state: {
            carried: 1
          },
          onUpdate: {
            tick(self, world) {
              for (const index of [0]) {
                render(woodBundle, {
                  pos: {
                    pos: vec3(index, 0, 0)
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const ____renderTemplate_prefab_woodBundleRoot_state = createStoreComponent({ stock: "f32" });`,
    );
    expect(result.code).toContain(
      `const ____renderTemplate_prefab_woodBundleRoot_state_strings = createStoreComponent({ label: "ui32" });`,
    );
    expect(result.code).toContain(
      `addComponent(world, ____renderTemplate_prefab_woodBundleRoot_state, ____renderTemplate_prefab_woodBundleRoot);`,
    );
    expect(result.code).toContain(
      `____renderTemplate_prefab_woodBundleRoot_state.stock[____renderTemplate_prefab_woodBundleRoot] = 2;`,
    );
    expect(result.code).toContain(
      `____renderTemplate_prefab_woodBundleRoot_state_strings.label[____renderTemplate_prefab_woodBundleRoot] = __internRuntimeString(world, "wood");`,
    );
  });

  it("should register update handlers for rendered prefab templates", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          woodBundle: {
            state: {
              bob: 0
            },
            onUpdate: {
              tick(self, world) {
                self.state.bob = self.state.bob + 1;
                moveBy(vec3(0, self.state.bob, 0));
              }
            }
          }
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              for (const index of [0]) {
                render(woodBundle, {
                  pos: {
                    pos: vec3(index, 0, 0)
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `addComponent(world, Updatable, ____renderTemplate_prefab_woodBundleRoot);`,
    );
    expect(result.code).toContain(
      `__setEntityUpdate(____renderTemplate_prefab_woodBundleRoot, () => {`,
    );
    expect(result.code).toContain(
      `____renderTemplate_prefab_woodBundleRoot_state.bob[____renderTemplate_prefab_woodBundleRoot] = ____renderTemplate_prefab_woodBundleRoot_state.bob[____renderTemplate_prefab_woodBundleRoot] + 1;`,
    );
    expect(result.code).toContain(
      `__moveEntityBy(____renderTemplate_prefab_woodBundleRoot, 0, ____renderTemplate_prefab_woodBundleRoot_state.bob[____renderTemplate_prefab_woodBundleRoot], 0);`,
    );
  });

  it("should use the explicit drag model for rendered prefab templates", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          woodBundle: {
            state: {
              dragging: false,
              moves: 0
            },
            components: {
              draggable: {
                dragging: self.state.dragging,
                followPointer: true
              }
            },
            onStart: {
              attach(self, world) {
                self.state.dragging.subscribe((dragging) => {
                  if (dragging) {
                    self.state.moves = self.state.moves + 1;
                  }
                });
              }
            }
          }
        };

        const root = {
          state: {
            carried: 1
          },
          onUpdate: {
            tick(self, world) {
              for (const index of [0]) {
                render(woodBundle, {
                  pos: {
                    pos: vec3(index, 0, 0)
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `addComponent(world, Draggable, ____renderTemplate_prefab_woodBundleRoot);`,
    );
    expect(result.code).toContain(
      `addComponent(world, DragState, ____renderTemplate_prefab_woodBundleRoot);`,
    );
    expect(result.code).toContain(
      `addComponent(world, DragFollowPointer, ____renderTemplate_prefab_woodBundleRoot);`,
    );
    expect(result.code).toContain(
      `DragState.active[____renderTemplate_prefab_woodBundleRoot] = false;`,
    );
    expect(result.code).not.toContain(
      `__registerDragHandlers(____renderTemplate_prefab_woodBundleRoot, {`,
    );
  });

  it("should register overlap handlers for rendered prefab templates", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          woodBundle: {
            state: {
              visits: 0
            },
            onStart: {
              watch(self, world) {
                overlapChanges(targetZone).subscribe((change) => {
                  if (change.added.length > 0) {
                    self.state.visits = self.state.visits + 1;
                  }
                  if (change.removed.length > 0) {
                    log("left");
                  }
                });
              }
            }
          }
        };

        const root = {
          children: {
            targetZone: {}
          },
          state: {
            carried: 1
          },
          onUpdate: {
            tick(self, world) {
              for (const index of [0]) {
                render(woodBundle, {
                  pos: {
                    pos: vec3(index, 0, 0)
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`OverlapLifecycle`);
    expect(result.code).toContain(
      `__observeSource({ kind: "entity", entity: ____renderTemplate_prefab_woodBundleRoot }, __queryChangesSource(() => __overlap(____renderTemplate_prefab_woodBundleRoot, targetZone, targetZone)),`,
    );
    expect(result.code).toContain(
      `____renderTemplate_prefab_woodBundleRoot_state.visits[____renderTemplate_prefab_woodBundleRoot] = ____renderTemplate_prefab_woodBundleRoot_state.visits[____renderTemplate_prefab_woodBundleRoot] + 1;`,
    );
  });

  it("should generate cross-entity state reads", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                placed: false
              }
            },
            indicator: {
              components: {
                visible: {
                  visible: world.token.state.placed
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const token_state = createStoreComponent({ placed: "ui8" });`);
    expect(result.code).toContain(`token_state.placed[token] = false;`);
    expect(result.code).toContain(
      `RuntimeFlags.visible[indicator] = __readRuntimeObjectStore(world.token, "state", "placed", false) ? 1 : 0;`,
    );
  });

  it("should reject direct cross-entity state writes", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                placed: false
              }
            },
            panel: {
              onUpdate: {
                tick(self, world) {
                  world.token.state.placed = true;
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.panel.onUpdate.tick cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
  });

  it("should prune optional runtime modules for a minimal program", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              components: {
                pos: {
                  pos: vec3(0, 0, 0)
                },
                rotate: {
                  rotation: vec3(0, 0, 0)
                }
              },
              onUpdate: {
                tick(self, world) {
                  moveBy(vec3(0, 0.1, 0));
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/assets`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/sound`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/touch`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/drag`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/overlap`);
    expect(result.code).toContain(`@7play/three-runtime/runtime/motion`);
    expect(result.code).toContain(`attachMotion(__runtime);`);
    expect(result.code).not.toContain(`attachModelAssets(__runtime);`);
    expect(result.code).not.toContain(`attachSound(__runtime);`);
    expect(result.code).not.toContain(`attachTouch(__runtime);`);
    expect(result.code).not.toContain(`attachDrag(__runtime);`);
    expect(result.code).not.toContain(`attachOverlap(__runtime);`);
    expect(result.code).toContain(`addComponent(world, LinearMotion, token);`);
    expect(result.code).not.toContain(`addComponent(world, Updatable, token);`);
  });

  it("should import pointer input without dragging in a raw input program", () => {
    const result = compileSevenPlayTs(
      `
        const models = {
          orb: "./orb.glb"
        };

        const root = {
          children: {
            token: {
              components: {
                model: {
                  model: orb
                },
                pos: {
                  pos: vec3(0, 0, 0)
                }
              },
              onStart: {
                tap(self, world) {
                  fromEvent("pointerdown").subscribe((_event) => {
                    if (hitsPointer(self)) {
                      log("tap");
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { attachModelAssets } from "@7play/three-runtime/runtime/assets";`,
    );
    expect(result.code).toContain(
      `import { attachPointerInput } from "@7play/three-runtime/runtime/pointer-input";`,
    );
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/sound`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/drag`);
    expect(result.code).not.toContain(`@7play/three-runtime/runtime/overlap`);
    expect(result.code).toContain(`attachModelAssets(__runtime);`);
    expect(result.code).toContain(`attachPointerInput(__runtime);`);
    expect(result.code).not.toContain(`attachSound(__runtime);`);
    expect(result.code).not.toContain(`attachDrag(__runtime);`);
    expect(result.code).not.toContain(`attachOverlap(__runtime);`);
    expect(result.code).not.toContain(`Draggable`);
  });

  it("should generate string-state-backed animation selection", () => {
    const result = compileSevenPlayTs(
      `
        const models = {
          worker: "./worker.glb"
        };

        const root = {
          children: {
            harvester: {
              state: {
                animation: "idle"
              },
              components: {
                model: {
                  model: worker
                },
                animate: {
                  clip: self.state.animation,
                  fade: 0.2
                }
              },
              onUpdate: {
                tick(self, world) {
                  self.state.animation = "walk";
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { AnimationSelection } from "@7play/three-runtime/runtime/components/animation";`,
    );
    expect(result.code).toContain(
      `const harvester_state_strings = createStoreComponent({ animation: "ui32" });`,
    );
    expect(result.code).toContain(
      `harvester_state_strings.animation[harvester] = __internRuntimeString(world, "idle");`,
    );
    expect(result.code).toContain(
      `AnimationSelection.clip[harvester] = __internRuntimeString(world, __resolveRuntimeString(world, harvester_state_strings.animation[harvester]));`,
    );
    expect(result.code).toContain(`addComponent(world, AnimationSelection, harvester);`);
    expect(result.code).toContain(
      `harvester_state_strings.animation[harvester] = __internRuntimeString(world, "walk");`,
    );
  });

  it("should lower ternary state access inside generated expressions", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              state: {
                dragging: false,
                animation: "idle",
              },
              onUpdate: {
                tick(self, world) {
                  self.state.animation = self.state.dragging ? "walk" : "idle";
                },
              },
            },
          },
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `worker_state_strings.animation[worker] = __internRuntimeString(world, worker_state.dragging[worker] ? "walk" : "idle");`,
    );
    expect(result.code).not.toMatch(/\bstate\.dragging\b/u);
  });

  it("should generate stable nested repeated-render loop keys", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          woodBundle: {}
        };

        const root = {
          children: {
            worker: {
              state: {
                carried: 2,
                layerCount: 2
              },
              onUpdate: {
                tick(self, world) {
                  const stackIndexes = [0, 1];
                  const rowIndexes = [0, 1];
                  for (const stackIndex of stackIndexes) {
                    for (const rowIndex of rowIndexes) {
                      render(woodBundle, {
                        pos: {
                          pos: vec3(stackIndex, rowIndex, 0)
                        },
                        scale: {
                          scalar: 1 - stackIndex / 10
                        }
                      });
                    }
                  }
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const stackIndexes = [0, 1];`);
    expect(result.code).toContain(`const rowIndexes = [0, 1];`);
    expect(result.code).toContain(`for (const stackIndex of stackIndexes) {`);
    expect(result.code).toContain(`for (const rowIndex of rowIndexes) {`);
    expect(result.code).toContain(`String(stackIndex)`);
    expect(result.code).toContain(`String(rowIndex)`);
    expect(result.code).toContain(`Position.x[__renderEntity] = stackIndex;`);
    expect(result.code).toContain(`Position.y[__renderEntity] = rowIndex;`);
    expect(result.code).toContain(`Scale.x[__renderEntity] = 1 - (stackIndex / 10);`);
  });

  it("should generate ringPositions helper loops for repeated render placement", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          treeNode: {}
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              for (const pos of ringPositions(vec3(1, 0, 2), 4, 2, 90)) {
                render(treeNode, {
                  pos: { pos }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const ringPositions = (center, radius, count, startAngle = 0) => {`,
    );
    expect(result.code).toContain(
      `for (const pos of ringPositions(new Vector3(1, 0, 2), 4, 2, 90)) {`,
    );
    expect(result.code).toContain(`Position.x[__renderEntity] = pos.x;`);
    expect(result.code).toContain(`Position.y[__renderEntity] = pos.y;`);
    expect(result.code).toContain(`Position.z[__renderEntity] = pos.z;`);
  });

  it("should generate side2d ringPositions on the x/y gameplay plane", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          space: "side2d"
        };

        const prefabs = {
          token: {}
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              for (const pos of ringPositions(vec2(1, 2), 4, 2, 90)) {
                render(token, {
                  pos: { pos }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__items.push(new Vector3(center.x + Math.cos(__angle) * radius, center.y + Math.sin(__angle) * radius, center.z));`,
    );
    expect(result.code).toContain(
      `for (const pos of ringPositions(new Vector3(1, 2, 0), 4, 2, 90)) {`,
    );
  });

  it("should generate gridPositions helper loops for repeated render placement", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          treeNode: {}
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              for (const pos of gridPositions({
                origin: vec3(-2, 0, -1),
                cols: 2,
                rows: 2,
                step: vec3(3, 0, 4)
              })) {
                render(treeNode, {
                  pos: { pos }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const gridPositions = ({ origin, cols, rows, step }) => {`);
    expect(result.code).toContain(
      `for (const pos of gridPositions({ origin: new Vector3(-2, 0, -1), cols: 2, rows: 2, step: new Vector3(3, 0, 4) })) {`,
    );
    expect(result.code).toContain(`Position.x[__renderEntity] = pos.x;`);
    expect(result.code).toContain(`Position.y[__renderEntity] = pos.y;`);
    expect(result.code).toContain(`Position.z[__renderEntity] = pos.z;`);
  });

  it("should generate side2d gridPositions on the x/y gameplay plane", () => {
    const result = compileSevenPlayTs(
      `
        const config = {
          space: "side2d"
        };

        const prefabs = {
          token: {}
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              for (const pos of gridPositions({
                origin: vec2(-2, -1),
                cols: 2,
                rows: 2,
                step: vec2(3, 4)
              })) {
                render(token, {
                  pos: { pos }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `__items.push(new Vector3(origin.x + __col * step.x, origin.y + __row * step.y, origin.z));`,
    );
    expect(result.code).toContain(
      `for (const pos of gridPositions({ origin: new Vector3(-2, -1, 0), cols: 2, rows: 2, step: new Vector3(3, 4, 0) })) {`,
    );
  });

  it("should lower local vector arrays and indexed path access in systems", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            token: {
              state: {
                progress: 1
              },
              onUpdate: {
                follow(self, world) {
                  const pathStops = [vec3(0, 0, 0), vec3(1, 0, 2)];
                  moveTo(pathStops[self.state.progress]);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const pathStops = [new Vector3(0, 0, 0), new Vector3(1, 0, 2)];`,
    );
    expect(result.code).toContain(
      `__moveEntityTo(token, pathStops[token_state.progress[token]].x, pathStops[token_state.progress[token]].y, pathStops[token_state.progress[token]].z);`,
    );
  });

  it("should generate structured state object stores and local nested mutation", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            plates: [
              { active: false, progress: 0 },
              { active: false, progress: 0 }
            ]
          },
          onUpdate: {
            tick(self, world) {
              const plates = self.state.plates;
              const plate = plates[0];
              plate.active = true;
              plate.progress = plate.progress + 1;
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `import { createStoreComponent, createObjectStoreComponent } from "@7play/three-runtime/runtime/component-store";`,
    );
    expect(result.code).toContain(
      `const root_state_objects = createObjectStoreComponent({ plates: true });`,
    );
    expect(result.code).toContain(
      `root_state_objects.plates[root] = [{ active: false, progress: 0 }, { active: false, progress: 0 }];`,
    );
    expect(result.code).toContain(`const plates = root_state_objects.plates[root];`);
    expect(result.code).toContain(`const plate = plates[0];`);
    expect(result.code).toContain(`plate.active = true;`);
    expect(result.code).toContain(`plate.progress = (plate.progress + 1);`);
  });

  it("should generate structured collection item replacement with implicit object merge", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          state: {
            plates: [
              { active: false, progress: 0, cooldown: 0, propId: -1 }
            ]
          },
          onUpdate: {
            tick(self, world) {
              const plates = self.state.plates;
              plates[0] = {
                active: true,
                progress: 0,
                cooldown: 0.42,
                propId: 3,
              };
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`const plates = root_state_objects.plates[root];`);
    expect(result.code).toContain(
      `plates[0] = Object.assign({}, plates[0], { active: true, progress: 0, cooldown: 0.42, propId: 3 });`,
    );
  });

  it("should bracket conditional render owners with repeated-render frame boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          token: {}
        };

        const root = {
          state: {
            show: true
          },
          onUpdate: {
            tick(self, world) {
              if (self.state.show) {
                render(token, {
                  pos: {
                    pos: vec3(0, 0, 0)
                  }
                });
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__setEntityUpdate(root, () => {`);
    expect(result.code).toContain(`__beginRepeatedRenderFrame(root);`);
    expect(result.code).toContain(
      `__reconcileRepeatedEntity(root, "__render:render_0", "prefab:token",`,
    );
    expect(result.code).toContain(`__endRepeatedRenderFrame(root);`);
  });

  it("should bracket loop render owners with repeated-render frame boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          token: {}
        };

        const root = {
          onUpdate: {
            tick(self, world) {
              const items = [0, 1, 2];
              for (const item of items) {
                if (item < 2) {
                  render(token, {
                    pos: {
                      pos: vec3(item, 0, 0)
                    }
                  });
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(`__setEntityUpdate(root, () => {`);
    expect(result.code).toContain(`__beginRepeatedRenderFrame(root);`);
    expect(result.code).toContain(
      `__reconcileRepeatedEntity(root, ["__render:render_0", String(item)].join(":"), "prefab:token",`,
    );
    expect(result.code).toContain(`__endRepeatedRenderFrame(root);`);
  });

  it("should reject indirect collection state alias writes while keeping helper boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          cell: {
            state: {
              goal: 0
            }
          }
        };

        const root = {
          children: {
            board: {
              children: {
                cells: collection(prefabs.cell, {
                  from: map(range(1), (_item, index) => ({
                    pos: vec3(index, 0, 0),
                    goal: index
                  }))
                })
              },
              onUpdate: {
                inspect(self, world) {
                  const cell = world.cells[0];
                  log(cell.state.goal);
                  cell.state.goal = 3;
                  destroy(cell);
                  deactivate(cell);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.board.onUpdate.inspect cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
  });

  it("should reject named world entity alias state writes while keeping helper boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            worker: {
              state: {
                goal: 0
              }
            },
            runner: {
              onUpdate: {
                update(self, world) {
                  const worker = world.worker;
                  log(worker.state.goal);
                  worker.state.goal = 3;
                  activate(worker);
                  destroy(worker);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0].messageText).toBe(
      "root.children.runner.onUpdate.update cannot directly mutate foreign entity state; use self.state or explicit reactive/helper surfaces instead.",
    );
  });

  it("should allow maybe-absent raycast targets at entity helper boundaries", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            target: {
              components: {
                raycastable: {}
              }
            },
            runner: {
              onUpdate: {
                step(self, world) {
                  const hits = raycast({
                    origin: vec3(0, 0, 0),
                    direction: vec3(1, 0, 0),
                  });
                  const firstHit = hits[0];
                  const target = firstHit.target;
                  destroy(target);
                  deactivate(target);
                }
              }
            }
          }
        };
      `,
      {
        backend: "threejs",
        fileName: "playable.sp",
      },
    );

    expect(result.diagnostics).toHaveLength(0);
    expect(result.code).toContain(
      `const hits = __raycast({ origin: new Vector3(0, 0, 0), direction: new Vector3(1, 0, 0) });`,
    );
    expect(result.code).toContain(`const firstHit = hits[0];`);
    expect(result.code).toContain(`const target = firstHit.target;`);
    expect(result.code).toContain(`__queueDestroyEntity(target);`);
    expect(result.code).toContain(`__deactivateEntity(target);`);
  });
});
