grammar SevenPlayCore

interface Program {
    config?: Config
    root: Entity
    sprites?: Sprites
    sounds?: Sounds
}

interface Entity {
    children: Entity[]
    components: Component[]
    events: Event[]
    name?: string
    systems: System[]
}

interface Component {}

interface System {}

interface Event {
    callbacks: System[]
    name: string
}

interface Config {
    background?: string
}

interface Sprite {
    name: string
    src: string
}

interface Sprites {
    items: Sprite[]
}

interface Sound {
    name: string
    src: string
}

interface Sounds {
    items: Sound[]
}

interface Vec2Expr {}

interface StringExpr {}

interface ScalarExpr {}

interface BooleanExpr {}

interface BuiltinScalar {
    name: string
}

interface ControllerTarget {}

interface AccessExpr {
    access: Access[]
}

interface ControllerAccessExpr extends AccessExpr {
    controller: @ControllerTarget
}

interface EntityAccessExpr extends AccessExpr {
    entity: @Entity
}

interface Access {
    member: string
}

interface PropertyAccess extends Access {}

interface CallAccess extends Access {}

InputKey returns string:
    'space' |
    'enter' |
    'left' |
    'right' |
    'up' |
    'down' |
    'a' |
    'b' |
    'c' |
    'd' |
    'e' |
    'f' |
    'g' |
    'h' |
    'i' |
    'j' |
    'k' |
    'l' |
    'm' |
    'n' |
    'o' |
    'p' |
    'q' |
    'r' |
    's' |
    't' |
    'u' |
    'v' |
    'w' |
    'x' |
    'y' |
    'z' |
    'tab' |
    'escape' |
    'shift' |
    'control' |
    'alt' |
    'meta' |
    'backspace';

// Technical entry rule required by Langium. Real authored entry rules live in 2D/3D grammars.
entry CoreDocument:
    marker=ID number=NUMBER text=STRING;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
