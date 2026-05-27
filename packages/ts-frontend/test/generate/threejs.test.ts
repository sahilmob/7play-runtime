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
                  observe(fromEvent("pointerdown"), (_event) => {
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
      `__observeInputEvent({ kind: "entity", entity: runner }, "pointerdown", (`,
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
      `const __queueDestroyEntity = (entity) => { if (entity != null) __queueRuntimeEntityDestroyHelper(__runtime, entity); };`,
    );
    expect(result.code).toContain(`runner_state.removed[runner] = true;`);
    expect(result.code).toContain(`__queueDestroyEntity(runner);`);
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
                  observe(fromEvent("pointerdown"), (_event) => {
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
                observe(self.fsm.context.ready, (ready) => {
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
      `__observeState({ kind: "state", entity: root, state: "idle" }, "root_fsm_context_state", "ready", root, (`,
    );
    expect(result.code).toContain(
      `(() => { const __prev = root_fsm_context_state.ready[root]; root_fsm_context_state.ready[root] = true; __commitStateWrite("root_fsm_context_state", "ready", root, __prev, root_fsm_context_state.ready[root]); })();`,
    );
  });

  it("should lower finite pipe chains into scoped runtime pipes", () => {
    const result = compileSevenPlayTs(
      `
        const sounds = {
          pop: "./pop.mp3"
        };

        const root = {
          onUpdate: {
            shoot(self, world) {
              pipe(
                raycast({
                  origin: vec3(0, 0, 0),
                  direction: vec3(1, 0, 0)
                }),
                take(1),
                delay(75),
                playSoundOnce(pop, { volume: 0.5 }),
                destroyTarget()
              );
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
      `import { addRuntimePipeCleanup as __addRuntimePipeCleanupHelper, attachPipe, createRuntimePipe as __createRuntimePipeHelper, disposeRuntimePipe as __disposeRuntimePipeHelper, scheduleRuntimePipeAnimation as __scheduleRuntimePipeAnimationHelper, scheduleRuntimePipeDelay as __scheduleRuntimePipeDelayHelper } from "@7play/three-runtime/runtime/pipe";`,
    );
    expect(result.code).toContain(`attachPipe(__runtime);`);
    expect(result.code).toContain(
      `const __createPipe = (scope) => __createRuntimePipeHelper(world, scope);`,
    );
    expect(result.code).toContain(
      `const __pipeDelay = (pipeId, delayMs, callback) => __scheduleRuntimePipeDelayHelper(world, pipeId, delayMs, callback);`,
    );
    expect(result.code).toContain(
      `const __pipeAnimate = (pipeId, durationMs, onProgress, onComplete) => __scheduleRuntimePipeAnimationHelper(world, pipeId, durationMs, onProgress, onComplete);`,
    );
    expect(result.code).toContain(
      `const __resolvePipeTargetEntity = (value) => { if (value == null) return null; if (typeof value === "number") return value; if (typeof value === "object" && "target" in value) return value.target ?? null; return __resolveRuntimeObjectEntity(value); };`,
    );
    expect(result.code).toContain(`const __pipe`);
    expect(result.code).toContain(`__createPipe({ kind: "entity", entity: root });`);
    expect(result.code).toContain(`__pipeDelay(`);
    expect(result.code).toContain(`__createSoundController("pop", { volume: 0.5 });`);
    expect(result.code).toContain(`const __pipeTarget`);
    expect(result.code).toContain(`__queueDestroyEntity(__pipeTarget`);
  });

  it("should lower explicit pipe step functions with hit locals", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            shoot(self, world) {
              pipe(
                raycast({
                  origin: vec3(0, 0, 0),
                  direction: vec3(1, 0, 0)
                }),
                take(1),
                (hit) => {
                  log(hit.distance);
                  destroy(hit.target);
                }
              );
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
    expect(result.code).toContain(`let __pipeCurrent`);
    expect(result.code).toContain(`console.log(__pipeCurrent`);
    expect(result.code).toContain(`.distance`);
    expect(result.code).toContain(`__queueDestroyEntity(__pipeCurrent`);
    expect(result.code).toContain(`.target);`);
  });

  it("should lower filter predicates before downstream pipe stages", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            shoot(self, world) {
              pipe(
                raycast({
                  origin: vec3(0, 0, 0),
                  direction: vec3(1, 0, 0)
                }),
                take(1),
                filter((hit: RaycastHit) => hit.itemIndex >= 0),
                (hit) => {
                  destroy(hit.target);
                }
              );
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
    expect(result.code).toContain(`if (!(__pipeCurrent`);
    expect(result.code).toContain(`.itemIndex >= 0))`);
    expect(result.code).toContain(`__queueDestroyEntity(__pipeCurrent`);
    expect(result.code).toContain(`.target);`);
  });

  it("should lower capture-based pipe helper steps onto the same current binding", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          onUpdate: {
            shoot(self, world) {
              pipe(
                raycast({
                  origin: vec3(0, 0, 0),
                  direction: vec3(1, 0, 0)
                }),
                take(1),
                destroy($1.target)
              );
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
    expect(result.code).toContain(`let __pipeCurrent`);
    expect(result.code).toContain(`__queueDestroyEntity(__pipeCurrent`);
    expect(result.code).toContain(`.target);`);
  });

  it("should lower state-owned observe setup into runtime observations", () => {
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
                    observe(
                      raycast({
                        origin: vec3(0, 0, 0),
                        direction: vec3(1, 0, 0)
                      }),
                      (hits) => {
                        pipe(
                          hits,
                          take(1),
                          destroyTarget()
                        );
                      }
                    );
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
      `import { addRuntimeObservationCleanup as __addRuntimeObservationCleanupHelper, attachObservation, createRuntimeObservation as __createRuntimeObservationHelper, setRuntimeObservationTick as __setRuntimeObservationTickHelper } from "@7play/three-runtime/runtime/observation";`,
    );
    expect(result.code).toContain(`attachObservation(__runtime);`);
    expect(result.code).toContain(
      `const __observe = (scope, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); __setRuntimeObservationTickHelper(world, observationId, callback); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observe({ kind: "state", entity: runner, state: "active" }, () => {`,
    );
    expect(result.code).toContain(`const __observed`);
    expect(result.code).toContain(`const __pipe`);
    expect(result.code).toContain(
      `__createPipe({ kind: "state", entity: runner, state: "active" });`,
    );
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
                    observe(self.state.ready, (ready) => {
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
      `import { addRuntimeObservationCleanup as __addRuntimeObservationCleanupHelper, attachObservation, createRuntimeObservation as __createRuntimeObservationHelper, setRuntimeObservationTick as __setRuntimeObservationTickHelper } from "@7play/three-runtime/runtime/observation";`,
    );
    expect(result.code).toContain(
      `import { subscribeRuntimeStateSignal as __subscribeRuntimeStateSignalHelper } from "@7play/three-runtime/runtime/state-signals";`,
    );
    expect(result.code).toContain(
      `const __observeState = (scope, storeId, field, entity, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const unsubscribe = __subscribeRuntimeStateSignalHelper(world, storeId, field, entity, callback); __addRuntimeObservationCleanupHelper(world, observationId, unsubscribe); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeState({ kind: "state", entity: runner, state: "idle" }, "runner_state", "ready", runner, (__observed`,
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
                    observe(matchesState(self, "active"), (active) => {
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
      `__observeState({ kind: "state", entity: runner, state: "idle" }, "RuntimeStateMachineState", "value", runner, (__observed`,
    );
    expect(result.code).toContain(`const active = __matchesState(runner, "active");`);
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
                    observe(currentState(self), (state) => {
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
    expect(result.code).toContain(`resolveRuntimeEntityState as __resolveRuntimeEntityStateHelper`);
    expect(result.code).toContain(
      `const __currentState = (entity) => __resolveRuntimeEntityStateHelper(world, entity);`,
    );
    expect(result.code).toContain(
      `__observeState({ kind: "state", entity: runner, state: "idle" }, "RuntimeStateMachineState", "value", runner, (__observed`,
    );
    expect(result.code).toContain(`const state = __currentState(runner);`);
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
                    observe(stateChanges(self), (change) => {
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
      `import { attachRuntimeEntityStateMachine as __attachRuntimeEntityStateMachineHelper, matchesRuntimeEntityState as __matchesRuntimeEntityStateHelper, registerRuntimeEntityStateLifecycle as __registerRuntimeEntityStateLifecycleHelper, registerRuntimeStateMachine as __registerRuntimeStateMachineHelper, resolveRuntimeEntityState as __resolveRuntimeEntityStateHelper, sendRuntimeEntityStateEvent as __sendRuntimeEntityStateEventHelper, subscribeRuntimeStateChanges as __subscribeRuntimeStateChangesHelper } from "@7play/three-runtime/runtime/fsm/entity";`,
    );
    expect(result.code).toContain(
      `const __observeStateChanges = (scope, entity, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const unsubscribe = __subscribeRuntimeStateChangesHelper(world, entity, callback); __addRuntimeObservationCleanupHelper(world, observationId, unsubscribe); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeStateChanges({ kind: "state", entity: runner, state: "idle" }, runner, (__observed`,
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
                    observe(query(world.cells), (cells) => {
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
      `const __observeQuery = (scope, evaluate, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousKeys = []; __setRuntimeObservationTickHelper(world, observationId, () => { const nextValues = evaluate(); const nextKeys = nextValues.map((value) => value?.entity ?? value); const changed = !initialized || nextKeys.length !== previousKeys.length || nextKeys.some((key, index) => key !== previousKeys[index]); if (!changed) { return; } initialized = true; previousKeys = nextKeys; callback(nextValues); }); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeQuery({ kind: "state", entity: board, state: "idle" }, () => __query(world.cells), (__observed`,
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
                    observe(query(world.cells, (cell) => cell.state.goal === 0), (cells) => {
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
      `__observeQuery({ kind: "state", entity: board, state: "idle" }, () => __query(world.cells, (cell) =>`,
    );
    expect(result.code).toContain(`__readRuntimeObjectState(cell, "goal", undefined) === 0`);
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
                    observe(queryChanges(world.cells, (cell) => cell.state.goal === 0), (change) => {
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
      `const __observeQueryChanges = (scope, evaluate, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousValues = []; let previousKeys = []; __setRuntimeObservationTickHelper(world, observationId, () => { const nextValues = evaluate(); const nextKeys = nextValues.map((value) => value?.entity ?? value); const changed = !initialized || nextKeys.length !== previousKeys.length || nextKeys.some((key, index) => key !== previousKeys[index]); if (!changed) { return; } const change = __queryChanges(nextValues, previousValues); initialized = true; previousValues = nextValues; previousKeys = nextKeys; callback(change); }); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeQueryChanges({ kind: "state", entity: board, state: "idle" }, () => __query(world.cells, (cell) => __readRuntimeObjectState(cell, "goal", undefined) === 0), (__observed`,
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
                    observe(overlapChanges(world.zone), (change) => {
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
      `__observeQueryChanges({ kind: "state", entity: runner, state: "idle" }, () => __overlap(runner, __resolveRuntimeObjectEntity(world.zone), world.zone), (__observed`,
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
                    observe(timer(250), (elapsed) => {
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
      `const __observeTimer = (scope, delayMs, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); const timeoutId = globalThis.setTimeout(() => { callback(delayMs); }, Math.max(0, delayMs)); __addRuntimeObservationCleanupHelper(world, observationId, () => globalThis.clearTimeout(timeoutId)); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeTimer({ kind: "state", entity: runner, state: "idle" }, 250, (__observed`,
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
                    observe(interval(100), (tick) => {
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
      `const __observeInterval = (scope, delayMs, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let tick = 0; const intervalId = globalThis.setInterval(() => { tick += 1; callback(tick); }, Math.max(0, delayMs)); __addRuntimeObservationCleanupHelper(world, observationId, () => globalThis.clearInterval(intervalId)); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeInterval({ kind: "state", entity: runner, state: "idle" }, 100, (__observed`,
    );
    expect(result.code).toContain(`const tick = __observed`);
    expect(result.code).toContain(`console.log(__observed`);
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
                    observe(fromEvent("pointerdown"), (event) => {
                      log(event.pressed);
                    });
                    observe(fromEvent("pointermove"), (event) => {
                      log(event.moved);
                    });
                    observe(fromEvent("keydown"), (event) => {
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
      `const __observeInputEvent = (scope, eventName, callback) => { const observationId = __createRuntimeObservationHelper(world, scope); let initialized = false; let previousPointer = null; let previousKeyboard = null; __setRuntimeObservationTickHelper(world, observationId, () => { const nextPointer = __snapshotPointer(); const nextKeyboard = __snapshotKeyboard(); if (!initialized) { initialized = true; previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } if (eventName === "pointermove" || eventName === "pointerdown" || eventName === "pointerup") { const moved = nextPointer.screenX !== previousPointer.screenX || nextPointer.screenY !== previousPointer.screenY; const downChanged = nextPointer.down !== previousPointer.down; const shouldEmit = eventName === "pointermove" ? moved : eventName === "pointerdown" ? nextPointer.pressed : nextPointer.released; if (!shouldEmit) { previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } callback({ type: eventName, current: nextPointer, previous: previousPointer, moved, downChanged, pressed: nextPointer.pressed, released: nextPointer.released, key: "", code: "", altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false }); previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } if (nextKeyboard.version === previousKeyboard.version || nextKeyboard.type !== eventName) { previousPointer = nextPointer; previousKeyboard = nextKeyboard; return; } callback({ type: eventName, current: null, previous: null, moved: false, downChanged: false, pressed: false, released: false, key: nextKeyboard.key, code: nextKeyboard.code, altKey: nextKeyboard.altKey, ctrlKey: nextKeyboard.ctrlKey, metaKey: nextKeyboard.metaKey, shiftKey: nextKeyboard.shiftKey, repeat: nextKeyboard.repeat }); previousPointer = nextPointer; previousKeyboard = nextKeyboard; }); return observationId; };`,
    );
    expect(result.code).toContain(
      `__observeInputEvent({ kind: "state", entity: runner, state: "idle" }, "pointerdown", (__observed`,
    );
    expect(result.code).toContain(
      `__observeInputEvent({ kind: "state", entity: runner, state: "idle" }, "pointermove", (__observed`,
    );
    expect(result.code).toContain(
      `__observeInputEvent({ kind: "state", entity: runner, state: "idle" }, "keydown", (__observed`,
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
                    observe(fromEvent("pointerdown"), (event) => {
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
      `__observeInputEvent({ kind: "state", entity: runner, state: "idle" }, "pointerdown", (__observed`,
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
              observe(fromEvent("keydown"), (event) => {
                log(event.key);
              });
            }
          },
          children: {
            runner: {
              onStart: {
                attach(self, world) {
                  observe(fromEvent("pointerdown"), (event) => {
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
      `__observeInputEvent({ kind: "world", key: "root" }, "keydown", (__observed`,
    );
    expect(result.code).toContain(
      `__observeInputEvent({ kind: "entity", entity: runner }, "pointerdown", (__observed`,
    );
  });

  it("should lower animate pipe operators into blocking pipe animations", () => {
    const result = compileSevenPlayTs(
      `
        const prefabs = {
          tracer: {}
        };

        const root = {
          onUpdate: {
            shoot(self, world) {
              pipe(
                raycast({
                  origin: vec3(0, 0, 0),
                  direction: vec3(1, 0, 0)
                }),
                take(1),
                claimEntity($1.target),
                spawn(prefabs.tracer),
                animate(moveTo($1.point), { duration: 75 }),
                destroyTarget()
              );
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
      `import { claimRuntimeEntity as __claimRuntimeEntityHelper } from "@7play/three-runtime/runtime/claim";`,
    );
    expect(result.code).toContain(
      `import { addRuntimePipeCleanup as __addRuntimePipeCleanupHelper, attachPipe, createRuntimePipe as __createRuntimePipeHelper, disposeRuntimePipe as __disposeRuntimePipeHelper, scheduleRuntimePipeAnimation as __scheduleRuntimePipeAnimationHelper, scheduleRuntimePipeDelay as __scheduleRuntimePipeDelayHelper } from "@7play/three-runtime/runtime/pipe";`,
    );
    expect(result.code).toContain(`attachPipe(__runtime);`);
    expect(result.code).toContain(
      `const __pipeAddCleanup = (pipeId, cleanup) => __addRuntimePipeCleanupHelper(world, pipeId, cleanup);`,
    );
    expect(result.code).toContain(
      `const __pipeClaimEntity = (pipeId, entity) => entity != null && __claimRuntimeEntityHelper(world, pipeId, entity);`,
    );
    expect(result.code).toContain(
      `const __pipeAnimate = (pipeId, durationMs, onProgress, onComplete) => __scheduleRuntimePipeAnimationHelper(world, pipeId, durationMs, onProgress, onComplete);`,
    );
    expect(result.code).toContain(`if (!__pipeClaimEntity(`);
    expect(result.code).toContain(`const __pipeSubject`);
    expect(result.code).toContain(`__pipeAddCleanup(`);
    expect(result.code).toContain(`__pipeAnimate(`);
    expect(result.code).toContain(`const __pipeMoveStartX`);
    expect(result.code).toContain(`__moveEntityTo(__pipeSubject`);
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
      `import { attachRuntimeEntityStateMachine as __attachRuntimeEntityStateMachineHelper, matchesRuntimeEntityState as __matchesRuntimeEntityStateHelper, registerRuntimeEntityStateLifecycle as __registerRuntimeEntityStateLifecycleHelper, registerRuntimeStateMachine as __registerRuntimeStateMachineHelper, sendRuntimeEntityStateEvent as __sendRuntimeEntityStateEventHelper } from "@7play/three-runtime/runtime/fsm/entity";`,
    );
    expect(result.code).toContain(
      `const __registerStateMachine = (definition) => __registerRuntimeStateMachineHelper(world, definition);`,
    );
    expect(result.code).toContain(
      `const __registerEntityStateLifecycle = (entity, hooks) => __registerRuntimeEntityStateLifecycleHelper(world, entity, hooks);`,
    );
    expect(result.code).toContain(
      `__attachEntityStateMachine(worker, __registerStateMachine({ initial: "idle", states: { idle: { START: "moving" }, moving: { STOP: "idle" } }, context: {} }));`,
    );
    expect(result.code).toContain(`__registerEntityStateLifecycle(worker, {`);
    expect(result.code).toContain(`if (__transition.to === "moving") {`);
    expect(result.code).toContain(`__moveEntityBy(worker, 1, 0, 0);`);
    expect(result.code).toContain(`if (__matchesState(worker, "moving")) {`);
    expect(result.code).toContain(`__rotateEntityTo(worker, 0, 90, 0);`);
    expect(result.code).toContain(`if (__matchesState(worker, "idle")) {`);
    expect(result.code).toContain(`__sendState(worker, "START");`);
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
    expect(result.code).toContain(`__sendState(worker, "START", { nextGoal: 2 });`);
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
      `import { Sprite } from "@7play/three-runtime/runtime/components/render";`,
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

  it("should lower path-follow components and helpers into the runtime capability", () => {
    const result = compileSevenPlayTs(
      `
        const root = {
          children: {
            plate: {
              components: {
                pathFollow: {
                  points: [vec2(0, 0), vec2(2, 0), vec2(2, 2)],
                  speed: 2,
                  orient: "tangent",
                  offset: vec3(0, 0, 0.2),
                }
              },
              onUpdate: {
                tick(self, world) {
                  startPath(self);
                  const pos = pathPosition(self);
                  const heading = pathHeading(self);
                  const segment = pathSegment(self);
                  const active = pathActive(self);
                  const complete = pathComplete(self);
                  log(pos.x + heading + segment + (active ? 1 : 0) + (complete ? 1 : 0));
                  stopPath(self);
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
      `import { PathFollow } from "@7play/three-runtime/runtime/components/path";`,
    );
    expect(result.code).toContain(
      `import { attachPathFollow, getRuntimePathHeading as __getRuntimePathHeadingHelper, getRuntimePathPosition as __getRuntimePathPositionHelper, getRuntimePathSegment as __getRuntimePathSegmentHelper, isRuntimePathActive as __isRuntimePathActiveHelper, isRuntimePathComplete as __isRuntimePathCompleteHelper, registerRuntimePath as __registerRuntimePathHelper, startRuntimePath as __startRuntimePathHelper, stopRuntimePath as __stopRuntimePathHelper } from "@7play/three-runtime/runtime/path-follow";`,
    );
    expect(result.code).toContain(`attachPathFollow(__runtime);`);
    expect(result.code).toContain(`addComponent(world, PathFollow, plate);`);
    expect(result.code).toContain(
      `PathFollow.pathId[plate] = __registerRuntimePath([new Vector3(0, 0, 0), new Vector3(2, 0, 0), new Vector3(2, 2, 0)]);`,
    );
    expect(result.code).toContain(`PathFollow.speed[plate] = 2;`);
    expect(result.code).toContain(
      `PathFollow.orient[plate] = (("tangent") === "tangent" ? 1 : 0);`,
    );
    expect(result.code).toContain(`__startPath(plate);`);
    expect(result.code).toContain(`const pos = __pathPosition(plate);`);
    expect(result.code).toContain(`const heading = __pathHeading(plate);`);
    expect(result.code).toContain(`const segment = __pathSegment(plate);`);
    expect(result.code).toContain(`const active = __pathActive(plate);`);
    expect(result.code).toContain(`const complete = __pathComplete(plate);`);
    expect(result.code).toContain(`__stopPath(plate);`);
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
                  observe(overlapChanges(zone), (change) => {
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
    expect(result.code).toContain(`attachObservation(__runtime);`);
    expect(result.code).toContain(
      `__observeQueryChanges({ kind: "entity", entity: runner }, () => __overlap(runner, zone, zone),`,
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
                  observe(overlapChanges(zone), (change) => {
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
    expect(result.code).toContain(`__observeQueryChanges({ kind: "entity", entity: runner }`);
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
                  observe(overlapChanges(zone), (change) => {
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
    expect(result.code).toContain(`if (__readRuntimeObjectState(world.zone, "open", false)) {`);
    expect(result.code).toContain(`__observeQueryChanges({ kind: "entity", entity: runner }`);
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
                  observe(self.state.dragging, (dragging) => {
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
      `__observeState({ kind: "entity", entity: token }, "DragState.active", "dragging", token, (__observed`,
    );
    expect(result.code).not.toContain(`__registerDragHandlers(token, {`);
    expect(result.code).toContain(`token_state.dropped[token] = true;`);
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
                  observe(fromEvent("pointerdown"), (_event) => {
                    if (hitsPointer(self)) {
                      self.state.dragging = true;
                    }
                  });

                  observe(fromEvent("pointerup"), (_event) => {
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
      `__observeInputEvent({ kind: "entity", entity: token }, "pointerdown", (`,
    );
    expect(result.code).toContain(`if (__hitsPointer(token)) {`);
    expect(result.code).toContain(`const __prev = DragState.active[token];`);
    expect(result.code).toContain(
      `__commitStateWrite("DragState.active", "dragging", token, __prev, DragState.active[token]);`,
    );
    expect(result.code).toContain(
      `__observeInputEvent({ kind: "entity", entity: token }, "pointerup", (`,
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
      `import { Sprite } from "@7play/three-runtime/runtime/components/render";`,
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
      `import { Sprite } from "@7play/three-runtime/runtime/components/render";`,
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
      `const __renderRoot_state = createStoreComponent({ stock: "f32" });`,
    );
    expect(result.code).toContain(
      `const __renderRoot_state_strings = createStoreComponent({ label: "ui32" });`,
    );
    expect(result.code).toContain(`addComponent(world, __renderRoot_state, __renderRoot);`);
    expect(result.code).toContain(`__renderRoot_state.stock[__renderRoot] = 2;`);
    expect(result.code).toContain(
      `__renderRoot_state_strings.label[__renderRoot] = __internRuntimeString(world, "wood");`,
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
    expect(result.code).toContain(`addComponent(world, Updatable, __renderRoot);`);
    expect(result.code).toContain(`__setEntityUpdate(__renderRoot, () => {`);
    expect(result.code).toContain(
      `__renderRoot_state.bob[__renderRoot] = __renderRoot_state.bob[__renderRoot] + 1;`,
    );
    expect(result.code).toContain(
      `__moveEntityBy(__renderRoot, 0, __renderRoot_state.bob[__renderRoot], 0);`,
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
                observe(self.state.dragging, (dragging) => {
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
    expect(result.code).toContain(`addComponent(world, Draggable, __renderRoot);`);
    expect(result.code).toContain(`addComponent(world, DragState, __renderRoot);`);
    expect(result.code).toContain(`addComponent(world, DragFollowPointer, __renderRoot);`);
    expect(result.code).toContain(`DragState.active[__renderRoot] = false;`);
    expect(result.code).not.toContain(`__registerDragHandlers(__renderRoot, {`);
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
                observe(overlapChanges(targetZone), (change) => {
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
      `__observeQueryChanges({ kind: "entity", entity: __renderRoot }, () => __overlap(__renderRoot, targetZone, targetZone),`,
    );
    expect(result.code).toContain(
      `__renderRoot_state.visits[__renderRoot] = __renderRoot_state.visits[__renderRoot] + 1;`,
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
      `RuntimeFlags.visible[indicator] = __readRuntimeObjectState(world.token, "placed", false) ? 1 : 0;`,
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
                  observe(fromEvent("pointerdown"), (_event) => {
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
