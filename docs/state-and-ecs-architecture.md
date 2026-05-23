# State and ECS Architecture

## Goal

Make the runtime architecture explicit so new language features do not drift into parallel state models.

The intended end state is:

- ECS-backed component stores are the single source of truth for gameplay state
- collections only provide stable addressability
- the Three.js object registry only provides scene/runtime attachment
- queries are used for broad participant selection
- direct entity/state access lowers to direct store access by entity id

## Core Model

### 1. ECS-backed state is authoritative

All gameplay state should ultimately live in ECS-style stores keyed by entity id.

This includes:

- built-in runtime components
  - `Position`
  - `Rotation`
  - `Scale`
  - `RuntimeFlags`
  - `Raycastable`
  - `Draggable`
- authored `state`
  - `self.state.hp`
  - `world.enemy.state.goal`
  - `world.cells[i].state.tint`

Author-facing `state` is not a separate storage model. It is a language-level surface that lowers into generated component stores.

### 2. Collections provide addressability, not alternate state

`collection(...)` should only solve:

- stable instance creation
- stable index-based access
- collection name/index -> entity id lookup

It should not introduce a second gameplay state container.

So:

- `world.cells[i]` means direct collection lookup
- `world.cells[i].state.goal` means direct access into canonical ECS-backed storage for that entity id

Collections are registries of entity identity, not storage owners.

Collection wrappers may exist as convenience bindings for authoring or debugging, for example:

- `{ entity, state }`
- thin `state` getters/setters that forward into canonical stores

That is allowed as long as:

- the wrapper carries identity plus forwarding only
- it does not own alternate gameplay truth
- generated direct access does not depend on the wrapper for correctness

### 3. Three.js object references are runtime attachments

The runtime must keep `entity id -> Object3D` references.

Those references are needed for:

- scene graph parenting
- render sync
- model attachment
- transform application
- spatial queries
- teardown/disposal

But the `Object3D` registry must not become a second gameplay-state system.

The `Object3D` is the render/runtime attachment.
The ECS/component stores remain the gameplay truth.

### 4. Queries are for broad selection, not direct access

Queries are the right tool for:

- all active `Updatable` entities
- all `Raycastable` participants
- all overlap/input participants

Queries are not the right tool for:

- `world.worker.state.hp`
- `world.cells[10]`
- known named entity access

Direct access should compile to:

- entity id lookup
- then direct store access

not runtime ECS queries.

## What This Means In Practice

### Direct access path

Examples:

- `self.state.hp`
- `world.enemy.state.goal`
- `world.cells[i].state.tint`

Should lower to:

- entity id resolution
- direct canonical store read/write

More specifically:

- `self.state.hp`
  - current entity id
  - then canonical store read/write
- `world.enemy.state.goal`
  - named entity id lookup
  - then canonical store read/write
- `world.cells[i].state.tint`
  - collection index to entity id lookup
  - then canonical store read/write

Bindings may carry identity only.
Bindings must not carry alternate gameplay state truth.

Examples of the resulting shape:

- `enemy_state.goal[enemy]`
- `cells_item_state_strings.tint[cellEntity]`

### Query path

Examples:

- update scheduling
- drag/touch participation
- overlap checks
- raycast participants

Should lower to runtime queries or runtime iteration over qualified entities/components.

## Boundaries We Want

### Allowed registries

- entity id -> `Object3D`
- collection name/index -> entity id
- repeated-render ownership/key -> entity id
- runtime metadata needed to interpret hits or ownership
  - e.g. collection item index

### Disallowed direction

Do not let registries become alternate gameplay-state containers.

Bad direction:

- collection wrapper storing state that is not written back to canonical stores
- `Object3D.userData` as gameplay source of truth
- runtime metadata carrying gameplay state that should live in stores

## Current Hybrid Model

Today the repo is already close to the target, but not fully explicit.

What is already good:

- built-in runtime state is store-backed
- authored state is generated into store-backed components
- collection item wrappers generally proxy into canonical stores
- runtime participation reads from canonical components/stores
- generated direct access resolves entity identity and canonical stores directly, even when wrappers exist

What still needs discipline:

- avoid adding new parallel state shapes casually
- keep collection wrappers thin
- make query vs direct-access boundaries clearer
- document which registries are structural only

## Cleanup Plan

### Step 1. Lock the model in docs

Use this document as the source of truth for:

- what owns gameplay state
- what owns identity
- what owns rendering
- what uses queries

### Step 2. Audit wrappers and proxies

Check every wrapper surface that exposes:

- `world.foo.state.bar`
- `world.cells[i].state.bar`

Make sure it is only a proxy into canonical stores, not duplicate state.

### Step 3. Audit runtime registries

Allowed registries should stay structural:

- object registry
- collection registry
- repeated-render registry

Remove or reject any registry role that starts holding gameplay truth.

### Step 4. Keep authored state and runtime components at the same backend tier

Conceptually:

- authored state is a component family
- runtime components are a component family

Different authoring surfaces are fine.
Different storage truths are not.

### Step 5. Add single-source-of-truth regression tests

Important tests:

- collection item state writes reflect in runtime behavior
- destroy/deactivate do not leave stale visual/runtime state
- proxy reads/writes match canonical store reads/writes
- raycast/overlap participation follows canonical active/visible state

## Guidance For New Features

Before adding a new primitive, answer:

1. Does it create a new state owner?
2. Does it duplicate information already in ECS-backed stores?
3. Is it structural metadata or gameplay truth?
4. Should it use direct access or a broad query?

If the feature introduces a second gameplay truth, the design is wrong.

## Definition Of Done

This architecture direction is in good shape when:

1. authored state and built-in components are both clearly ECS-backed stores
2. collections only provide identity/addressability
3. `Object3D` references are only runtime/render attachments
4. query use is restricted to broad participant selection
5. direct entity/state access lowers to direct store access
6. regression tests protect against new parallel-state drift
