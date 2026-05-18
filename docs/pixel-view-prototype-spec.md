# Pixel View Prototype Spec

## Goal

Build a first playable prototype for **Pixel View** using the current language primitives, starting in **Three.js** with a flat 2D-like presentation.

This prototype should stress:

- drag/drop scheduling
- queueing
- conveyor progression
- perimeter-based matching/removal
- item return/parking

It should avoid introducing new family-specific helpers up front.

## Decision: Three.js-backed flat presentation

Start in the 3D language/runtime, but present the game as effectively 2D.

Reasons:

- long-term direction is a single Three.js-backed language/runtime
- this reduces maintenance compared to keeping a parallel 2D stack
- the game is still fundamentally grid- and slot-based, so gameplay should remain planar and forward-facing

This means:

- use the 3D language surface
- place gameplay on a flat plane
- use a forward-facing or otherwise non-rotating camera setup
- avoid depth as a meaningful gameplay dimension

This is not a “3D game” design decision so much as a rendering/runtime architecture decision.

## First prototype scope

The first prototype should include:

- central pixel drawing
- 4 props
- 3 conveyor plates
- 1 waiting/drop zone
- automatic plate pickup from the waiting zone
- color-matching perimeter popping
- return of partially used props to their home slot

The first prototype should **not** include:

- polished art
- full raycasting
- animation-heavy presentation
- advanced power-ups or special rules

## Board layout

### Central drawing

- A rectangular pixel grid in the middle of the screen
- Suggested first size: `6 x 6` or `8 x 8`
- Each pixel has one of 4 colors
- Initial colors are random
- Rendered as flat tiles/sprites/planes on a shared board plane

### Conveyor

- A fixed inverted-U conveyor around the drawing
- Conveyor path is discrete, not continuous
- Plates move along path slots over time

Suggested conceptual shape:

- left vertical lane up
- top horizontal lane across
- right vertical lane down

The conveyor should be modeled as:

- a sequence of slots
- each slot has a 2D position
- each plate advances one slot at a time on a timer

Even in Three.js, these positions should still be treated as planar board coordinates.

### Prop rack

- 4 home slots
- arranged in a `2 x 2` grid near the lower screen area
- each slot is assigned one prop/color

### Waiting/drop zone

- single slot above the prop rack
- accepts at most one prop at a time

## Game entities/state

### Pixels

Each pixel should have:

- grid position
- color
- alive/removed boolean

Derived concept:

- a pixel is eligible only if it is on the current perimeter of the remaining shape

### Props

There are 4 props total, one per color.

Each prop should have:

- color
- remaining count
- home slot id
- lifecycle state

Suggested lifecycle states:

- `home`
- `waiting`
- `loaded`
- `returning` or direct transition back to `home`
- `empty`

A prop can only be scheduled once at a time:

- if in waiting zone or on a plate, its home slot should appear empty

### Plates

There are 3 plates.

Each plate should have:

- conveyor slot index
- occupied boolean
- loaded prop id or empty

## Core loop

1. Player drags a prop from its home slot into the waiting zone
2. If a plate is empty, it picks up the waiting prop
3. Plate moves along the conveyor path
4. While traveling, the loaded prop tries to pop matching perimeter pixels
5. Each popped pixel:

- removes one pixel
- reduces prop count by 1

6. If prop count reaches 0, the prop is exhausted
7. If the plate reaches the conveyor end and prop count is still `> 0`, return the prop to its home slot

## Perimeter rule

For the first prototype, do **not** implement true geometric raycasting.

Instead:

- treat each side/lane of the conveyor as scanning toward the center
- choose the first eligible perimeter pixel in the relevant scan direction
- if its color matches the loaded prop, pop it

This keeps the first version discrete and testable.

## Timing model

Use explicit timers/state, not overlap-driven interaction.

Suggested timing:

- conveyor step timer
- optional fire cooldown per plate

Behavior should be driven by:

- update systems
- discrete slot progression
- explicit selection of target pixels

## Visual behavior

Minimum required visual clarity:

- visible central pixel grid
- visible U-shaped conveyor
- visible moving plates
- visible props in rack
- visible waiting zone occupancy
- visible empty home slot when a prop is scheduled
- visible pixel removal

The first version does not require full 3D depth cues. Flat planes, flat sprites, or shallow 3D props are acceptable as long as the board reads clearly.

## Likely primitive pressure points

This family is likely to test:

- discrete path/slot progression
- adjacency/perimeter detection
- selection/query ergonomics
- queue/buffer state modeling
- drag/drop ownership transitions
- flat scene composition in the Three.js-backed language/runtime

Potential future primitive candidates, only if needed:

- adjacency/grid helpers
- slot/path helpers
- query helpers for nearest/first eligible target

## Recommended implementation order

1. Static board layout
2. Pixel grid with random colors
3. Prop rack + waiting zone
4. Drag/drop into waiting zone
5. Plates moving on discrete conveyor slots
6. Auto-loading from waiting zone into first free plate
7. Perimeter matching/removal
8. Prop count depletion and return-to-home

## Success criteria for first prototype

The first prototype is successful if:

- player can schedule props
- plates carry props around the conveyor
- matching perimeter pixels get removed
- counts decrement correctly
- props return to their home slot when partially used
- the scheduling decision feels meaningful with only 3 plates and 4 props
