# Multi-Language Plan for Playable-Ad Authoring

## Summary

We should not keep growing one universal 7play grammar.

Mixing:

- 2D backend semantics
- 3D backend semantics
- backend-specific capabilities
- higher-level gameplay/playable-ad abstractions

into one language will make parsing, validation, generation, autocomplete, and long-term maintenance harder than necessary.

The right direction is a layered language architecture:

1. a small shared core
2. authored dimensional-family languages
3. higher-level playable-ad authoring languages on top

This plan assumes:

- KAPLAY remains the 2D backend
- Three.js + bitECS becomes the first 3D backend
- the product is optimized for playable ads, not general game development
- the future drag-and-drop builder should expose only relevant concepts for the chosen ad format

## Why Split

The problem is not only 2D vs 3D.

We also want higher-level first-class mechanics such as:

- `arrowKeysMovement`
- other normalized gameplay helpers
- eventually genre/sub-genre or template-family specific mechanics

If everything lives in one grammar, we end up with:

- too many keywords available everywhere
- validators carrying too much policy
- generators full of backend branches
- weak autocomplete because irrelevant constructs are still visible
- harder evolution of UI metadata for the builder

Splitting the language lets us make invalid constructs unavailable earlier:

- at parse time where possible
- at completion time
- at validation time with smaller, more precise rule sets

## Core Recommendation

Do not use a root-level `backend` field to choose which language service parses the file.

Langium chooses language services before parsing, typically by language id or file extension. So the clean model is:

- one Langium language/service per authored language
- shared services where appropriate
- separate file types or editor language ids

A backend field may still exist as metadata if useful, but it should not be the mechanism that decides which parser to use.

## Proposed Language Layers

### 1. Shared Core

Purpose:

- define the smallest reusable semantic substrate

Should contain only concepts that genuinely survive across backends and authoring modes:

- entities
- children
- naming and references
- basic scalar / boolean / string expressions
- `if`
- `let`
- `set`
- locals and scopes
- generic event/system block structure
- generic call/access model

This layer should be intentionally small.

It is not the end-user language most people author in.

### 2. Authored Dimensional-Family Languages

Purpose:

- expose 2D- or 3D-shaped authored concepts while keeping shared core available by default

Initial split:

- `7play-2d`
- `7play-3d`

Later:

- backend-specific profiles under each family, only if needed

These languages import the core and add family-specific vocabulary and validation.

Backend selection happens underneath these languages at compile/generation time.

#### `7play-2d`

Examples of concepts that belong here:

- `sprite`
- `rect`
- `circle`
- `polygon`
- `drawRect`
- `drawText`
- 2D motion and draw semantics

The first backend profile under `7play-2d` is:

- KAPLAY

Future 2D backends can be added later without changing the authored `.sp2` surface.

#### `7play-3d`

Examples of concepts that belong here:

- `model`
- `camera`
- `light`
- 3D transforms and orientation helpers
- rigidbody / collision style concepts
- UI/HUD concepts

The first backend profile under `7play-3d` is:

- Three.js + bitECS

Future 3D backends can be added later without changing the authored `.sp3` surface.

### 3. Playable-Ad Authoring Languages

Purpose:

- provide higher-level, domain-shaped authoring surfaces
- narrow the available constructs to what a specific ad format needs

This is the important extra layer.

We are not building a general-purpose game DSL first. We are building a playable-ad authoring system that will later power:

- a drag-and-drop builder
- guided creation flows
- format-specific or mechanic-specific palettes

So the real top-level languages should likely look more like:

- `7play-2d-runner-ad`
- `7play-2d-merge-ad`
- `7play-2d-shooter-ad`
- `7play-3d-collection-ad`
- `7play-3d-obstacle-ad`
- `7play-3d-interaction-ad`

These names are placeholders. "Genre" is close, but "playable-ad format" or "interaction family" is more accurate.

Each high-level language should:

- import exactly one dimensional-family language
- expose only relevant building blocks
- provide stronger defaults
- carry normalization into lower-level systems/components

Example:

- `7play-2d-runner-ad`
  - may expose lanes, collectibles, obstacles, score, swipe/jump mechanics
  - may normalize to KAPLAY entities/components/systems

- `7play-3d-collection-ad`
  - may expose pickups, camera rig, orbit or follow camera, path movement, goal zones
  - may normalize to Three.js + bitECS scene entities, transforms, collisions, audio, UI

## Architecture Shape

Recommended stack:

1. `7play-core`
2. `7play-2d` and `7play-3d`
3. one or more high-level playable-ad languages per interaction family
4. lowering into a domain IR
5. normalization into backend-specific generation IR
6. code generation

In other words:

- dimensional authored-language split is one axis
- backend target selection is another axis
- authoring-surface split is another axis

Do not merge those concerns into one huge grammar.

## File and Service Model

Suggested first-pass language ids:

- `7play-core`
- `7play-2d`
- `7play-3d`

Possible later authoring ids:

- `7play-runner-ad`
- `7play-merge-ad`
- `7play-collection3d-ad`

Possible file extension approach:

- `.sp2` for 7play 2D-authored files
- `.sp3` for 7play 3D-authored files
- `.7pa` or more specific extensions for high-level playable-ad languages

Near-term recommendation:

- use `.sp2` and `.sp3` first
- revisit more specific extensions later only if the high-level language layer truly needs them

The important part is:

- one extension maps to one Langium language service
- each top-level authored language includes `7play-core` by default

## Validation Strategy

Split validation by layer.

### Core validation

- scope rules
- use-before-declaration
- generic expression typing
- generic reference resolution

### Backend validation

- backend-profile capabilities
- valid component/property/method access for the selected backend target
- backend-only lowering legality
- asset/type restrictions

### High-level playable-ad validation

- format-specific structural requirements
- required mechanic combinations
- builder-facing constraints
- content guardrails for a selected interaction family

This gives better diagnostics and cleaner autocomplete because each layer only knows what it should know.

## IDE and Builder Implications

This split is good for IDE support.

Benefits:

- completions can be narrower
- hover and docs can be more contextual
- syntax highlighting can stay language-specific
- diagnostics become smaller and more relevant

It is also good for the builder.

The builder should not expose the entire backend language. It should expose:

- the selected high-level playable-ad language
- the relevant node palette for that language
- the relevant property editor metadata for that language

That means the builder flow can be:

1. user selects ad family
2. system selects authored dimensional language
3. system selects or defaults the backend profile for that family
4. palette and inspector are filtered to that language's registry
5. lowering handles the rest

## Registry Implications

This plan assumes the registry becomes layer-aware.

Registry entries should be tagged by:

- language layer
- dimensional-family support
- backend-profile support
- playable-ad family support
- capability requirements

For example:

- `arrowKeysMovement`
  - supported in `7play-2d`
  - maybe supported in some `7play-3d` high-level families
  - hidden from unrelated authoring modes

- `light`
  - exposed in `7play-3d`
  - absent from `7play-2d`

## Normalization Strategy

High-level playable-ad languages should normalize downward.

Example shape:

- high-level playable-ad AST
- lower to dimensional-family AST/IR
- lower to backend generation IR
- generate target code

This keeps high-level mechanics first-class without polluting the backend-layer grammar.

Example:

- `laneRunnerPlayer`
- `spawnCollectibles`
- `finishLine`

should not have to exist in `7play-core`.

They belong in higher-level languages and normalize into lower-level entities/components/systems.

## Suggested Rollout

### Phase 1

Split current language into:

- `7play-core`
- `7play-2d`

Goal:

- preserve current behavior while separating core from the authored 2D language surface

### Phase 2

Introduce:

- `7play-3d`

Goal:

- define the first minimal authored 3D language

Recommended initial 3D surface:

- entities
- children
- transforms
- model/mesh
- camera
- light
- HUD text
- input/update systems
- basic audio

### Phase 3

Introduce the first high-level playable-ad language on top of `7play-2d`.

Goal:

- prove the top-layer architecture before doing many families

Pick one narrow family, for example:

- runner
- collection
- merge

### Phase 4

Introduce the first high-level 3D playable-ad language on top of `7play-3d`.

Goal:

- validate that the same layering works for 3D

## What We Should Avoid

- one giant grammar for all backends and all playable-ad families
- backend selection by root field after parse
- binding the authored language directly to one engine when a dimensional family is enough
- exposing raw backend constructs directly to the builder as the main authoring surface
- pushing all backend/playable-ad policy into validators while keeping the grammar broad

## Recommended Near-Term Decision

Adopt this target architecture:

- `7play-core`
- `7play-2d`
- `7play-3d`
- backend profiles under each family
- later: high-level playable-ad languages above them

And treat:

- shared core
- authored dimensional language
- backend profile
- playable-ad authoring language

as separate layers from the start.

Additional decisions:

- top-level authored file types should be dimensional-family languages, not engine-specific languages
- shared high-level mechanics may normalize into both 2D and 3D where that makes sense, but we should expect only a small shared set
- core language constructs should remain fully authorable, even if the future UI chooses to hide some of them in guided flows

That is the cleanest path for:

- maintenance
- code generation
- IDE support
- type safety
- builder ergonomics

## Open Questions

- Exact names for the top-level playable-ad languages
  - can be decided later once the first interaction families are clearer
- Which small set of high-level mechanics should normalize into both 2D and 3D
  - expectation: only a handful
- Whether high-level playable-ad languages eventually need their own extensions beyond `.sp2` / `.sp3`
  - not needed yet

## Resolved Decisions

- `7play-core` remains authorable and is included by default in both `.sp2` and `.sp3`.
- Top-level authored file types are dimensional-family languages, not engine-specific languages.
- `.sp2` maps to `7play-2d`.
- `.sp3` maps to `7play-3d`.
- Backend selection sits underneath the authored language as a compiler/backend-profile concern.
- Shared high-level mechanics can target both 2D and 3D when they are genuinely common.
- Use `.sp2` and `.sp3` as the initial file extensions.
- Core language constructs should remain fully authorable by users.
- The future UI may choose to hide some core constructs in guided or drag-and-drop flows, but that is a presentation decision, not a language restriction.
