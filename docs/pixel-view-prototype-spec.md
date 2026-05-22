# Pixel View Prototype Spec

## Goal

Build the first playable **Pixel View** prototype in the current TS-native 7play DSL and `threejs` runtime.

This prototype should behave like a **board game**:

- top-down presentation
- discrete slots
- no isometric camera
- no world traversal feeling

The prototype is about:

- drag/drop scheduling
- conveyor timing
- perimeter-based pixel removal
- prop depletion / return flow

## Core Board Layout

The game board has four major zones:

1. a central pixel grid
2. a conveyor belt shaped like a flipped `U`
3. a drop zone below the board
4. a prop rack below the drop zone

### Central pixel grid

Inside the hollow area of the `U`, there is a rectangular grid of pixels.

Initial target shape:

- `5 x 7` pixel grid

Conceptually:

```txt
---------------
| p p p p p p p |
| p p p p p p p |
| p p p p p p p |
| p p p p p p p |
| p p p p p p p |
```

Each pixel:

- has one of 4 colors
- starts alive
- can be removed

Only pixels on the **current perimeter** are eligible to be removed.

### Conveyor belt

The conveyor is a flipped `U` around the top and sides of the board.

Important rules:

- movement direction is **anti-clockwise**
- movement is discrete by slot
- the conveyor has a start side and an end side
- plates move one slot at a time

This is not a decorative path.  
It is the main gameplay timing structure.

### Drop zone

Below the board there is a single square drop zone:

```txt
-------
|  DZ |
-------
```

Rules:

- only one prop can occupy it at a time
- player drags props into it
- it acts as the waiting buffer for the conveyor

### Prop rack

Below the drop zone there are 4 props in fixed home positions:

```txt
R              G
B              Y
```

Where:

- `R` = red prop
- `G` = green prop
- `B` = blue prop
- `Y` = yellow prop

Each prop has:

- a color
- a counter
- a home slot

## Pieces

### Props

There are exactly 4 props, one per color.

Each prop has:

- `color`
- `count`
- `home slot`
- `scheduled` / `waiting` / `loaded` / `returning` / `removed` style lifecycle state

Rules:

- player can drag one prop at a time into the drop zone
- while a prop is scheduled or loaded, its home slot should appear empty
- if a prop’s counter reaches `0`, it is removed from the game
- if a prop reaches the end of the belt with counter still above `0`, it returns to its home slot

### Plates

There are exactly 3 plates.

Each plate has:

- current conveyor slot
- occupied / empty
- loaded prop or empty
- cycle state

Rules:

- plates move around the conveyor
- if a plate is empty and a prop is waiting in the drop zone, it picks it up
- if a plate completes its cycle and no prop is waiting, it should rack/park on the side instead of acting loaded

### Pixels

Each pixel has:

- grid position
- color
- alive / removed

Derived rule:

- only perimeter pixels are valid targets

## Main Loop

### 1. Schedule a prop

The player drags one prop from its home slot into the drop zone.

Rules:

- drop zone must be empty
- only one prop can wait there at a time

### 2. Plate pickup

If any plate is empty and a prop is in the drop zone:

- that prop is picked up
- the drop zone becomes empty
- the prop begins moving with the plate on the conveyor

### 3. Conveyor motion

The loaded plate moves anti-clockwise along the flipped-`U` conveyor.

Motion is:

- discrete
- timer-driven
- slot-by-slot

### 4. Pixel killing

While the prop is moving along the conveyor:

- if a perimeter pixel matches the prop color
- the prop may kill that pixel
- killing a pixel reduces the prop counter by `1`
- the pixel becomes removed

This process continues until either:

- the prop reaches the end of the belt
- or the prop counter reaches `0`

### 5. End of cycle resolution

If the prop counter reaches `0`:

- the prop is removed from the game
- it does not return to the rack

If the prop reaches the end of the belt and counter is still above `0`:

- the prop returns to its original home slot
- the home slot becomes occupied again

### 6. Plate continuation

When a plate completes its cycle:

- if a prop is waiting in the drop zone, it can load again
- otherwise it should park/rack on the side in its idle state

## Matching Rule

For the first prototype:

- do not implement physical raycasting
- do not implement continuous aim

Instead:

- derive a valid perimeter target from the board state
- use conveyor progress / side context to decide scan direction if needed
- remove the first valid matching perimeter pixel

The rule should stay discrete and deterministic.

## Presentation Rules

This prototype must visually read as:

- a board game
- a puzzle surface
- a discrete scheduling game

It must **not** read as:

- an isometric scene
- a miniature diorama
- a character/world traversal game

Required presentation direction:

- `view: "topdown"`

Visual clarity requirements:

- clear pixel board
- clear flipped-`U` conveyor
- clear plate positions
- clear drop zone
- clear prop rack
- clear remaining count for each prop
- clear removed pixels

## State Model To Preserve

At minimum the prototype needs state for:

### Global / board state

- pixel colors
- pixel alive/removed flags
- perimeter eligibility

### Drop zone state

- occupied / empty
- waiting prop id

### Prop state

- count
- home slot
- scheduled / waiting / loaded / removed

### Plate state

- slot index
- loaded prop id
- occupied / empty
- active / parked
- step cooldown

## Primitive Pressure This Prototype Creates

This prototype is useful because it stresses:

- board-shaped layout
- repeated slot data
- repeated token data
- path/slot progression
- data-driven authoring

The most likely future language pressure from this family is:

1. authored arrays / records
2. stronger iteration over authored data
3. symbolic variants
4. path data / traversal helpers

It does **not** justify adding:

- pixel-family helper primitives
- board-specific DSL sections
- conveyor-specific syntax

## Success Criteria

The prototype is successful if:

1. the player can drag a prop into the drop zone
2. an empty plate picks it up
3. plates move anti-clockwise around the flipped `U`
4. matching perimeter pixels are removed
5. prop count decreases correctly
6. props return home if count remains
7. props disappear if count reaches `0`
8. the whole game reads clearly as a top-down board game
