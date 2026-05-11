grammar SevenPlayCore

interface Program {
    config?: Config
    root: Entity
    sprites?: Sprites
    sounds?: Sounds
}

interface ScalarTarget {}

interface Entity extends ScalarTarget {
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
interface StringLiteralExpr extends StringExpr {
    value: string
}
interface ConcatStringExpr extends StringExpr {
    parts: StringExpr[]
}
interface FixedStringExpr extends StringExpr {
    value: ScalarExpr
    digits?: number
}
interface ConditionalStringExpr extends StringExpr {
    condition: BooleanExpr
    thenValue: StringExpr
    elseValue: StringExpr
}

interface ScalarExpr {}
interface NumberLiteralExpr extends ScalarExpr {
    value?: number
}
interface AddScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface SubScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface MulScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface DivScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface BareScalarRefExpr extends ScalarExpr, AccessExpr {
    target: @ScalarTarget
}
interface LocalScalarRefExpr extends ScalarExpr {
    local: string
}
interface ControllerScalarRefExpr extends ScalarExpr, AccessExpr {
    controller: @ControllerTarget
}

interface BooleanExpr {}
interface BooleanLiteralExpr extends BooleanExpr {
    value?: string
}
interface EqScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface NeScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface GtScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface GteScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface LtScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface LteScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}
interface NotBooleanExpr extends BooleanExpr {
    value: BooleanExpr
}
interface AndBooleanExpr extends BooleanExpr {
    left: BooleanExpr
    right: BooleanExpr
}
interface OrBooleanExpr extends BooleanExpr {
    left: BooleanExpr
    right: BooleanExpr
}
interface ControllerBooleanRefExpr extends BooleanExpr, AccessExpr {
    controller: @ControllerTarget
}

interface BuiltinScalar extends ScalarTarget {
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

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

StringLiteralExpr returns StringLiteralExpr:
    value=STRING;

StringExpr returns StringExpr:
    ConditionalStringExpr | ConcatStringExpr | FixedStringExpr | StringLiteralExpr;

ConcatStringExpr returns ConcatStringExpr:
    'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';

FixedStringExpr returns FixedStringExpr:
    'fixed' '(' value=ScalarExpr ')' digits=NUMBER;

ConditionalStringExpr returns ConditionalStringExpr:
    'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;

BooleanLiteralExpr returns BooleanLiteralExpr:
    value=('true' | 'false');

BooleanExpr returns BooleanExpr:
    BooleanOrExpr;

BooleanOrExpr returns BooleanExpr:
    BooleanAndExpr ({OrBooleanExpr.left=current} '||' right=BooleanAndExpr)*;

BooleanAndExpr returns BooleanExpr:
    BooleanUnaryExpr ({AndBooleanExpr.left=current} '&&' right=BooleanUnaryExpr)*;

BooleanUnaryExpr returns BooleanExpr:
    {NotBooleanExpr} '!' value=BooleanUnaryExpr |
    BooleanPrimaryExpr;

BooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    ControllerBooleanRefExpr |
    ScalarComparisonExpr |
    '(' BooleanExpr ')';

ScalarComparisonExpr returns BooleanExpr:
    ScalarExpr (
        {EqScalarExpr.left=current} '==' right=ScalarExpr |
        {NeScalarExpr.left=current} '!=' right=ScalarExpr |
        {GteScalarExpr.left=current} '>=' right=ScalarExpr |
        {LteScalarExpr.left=current} '<=' right=ScalarExpr |
        {GtScalarExpr.left=current} '>' right=ScalarExpr |
        {LtScalarExpr.left=current} '<' right=ScalarExpr
    );

ScalarExpr returns ScalarExpr:
    ScalarAddExpr;

ScalarAddExpr returns ScalarExpr:
    ScalarMulExpr
    ({AddScalarExpr.left=current} '+' right=ScalarMulExpr
    | {SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

ScalarMulExpr returns ScalarExpr:
    ScalarPrimaryExpr
    ({MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr
    | {DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr)*;

ScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    BareScalarRefExpr |
    LocalScalarRefExpr |
    ControllerScalarRefExpr |
    '(' ScalarExpr ')';

BareScalarRefExpr returns BareScalarRefExpr:
    target=[ScalarTarget:ScalarTargetName]
    (
        access+=ScalarEntityPropertyAccessSegment |
        access+=ScalarEntityVectorPropertyAccessSegment access+=ScalarEntityAxisAccessSegment
    )?;

LocalScalarRefExpr returns LocalScalarRefExpr:
    'local' local=ID;

ControllerScalarRefExpr returns ControllerScalarRefExpr:
    'controller' controller=[ControllerTarget:ID]
    (
        access+=ControllerScalarPropertyAccessSegment |
        access+=ControllerScalarCallAccessSegment
    );

ControllerBooleanRefExpr returns ControllerBooleanRefExpr:
    'controller' controller=[ControllerTarget:ID] access+=ControllerBooleanPropertyAccessSegment;

ScalarTargetName returns string:
    ID |
    'dt' |
    'height' |
    'width';

ScalarEntityPropertyAccessSegment returns PropertyAccess:
    '.' member=ScalarEntityPropertyMember;

ScalarEntityVectorPropertyAccessSegment returns PropertyAccess:
    '.' member=ScalarEntityVectorPropertyMember;

ScalarEntityAxisAccessSegment returns PropertyAccess:
    '.' member=ScalarEntityAxisMember;

ControllerScalarPropertyAccessSegment returns PropertyAccess:
    '.' member=ControllerScalarPropertyMember;

ControllerScalarCallAccessSegment returns CallAccess:
    '.' member=ControllerScalarCallMember '(' ')';

ScalarEntityPropertyMember returns string:
    'angle' |
    'height' |
    'opacity' |
    'radius' |
    'speed' |
    'width';

ScalarEntityVectorPropertyMember returns string:
    'dir' |
    'pos' |
    'velocity';

ScalarEntityAxisMember returns string:
    'x' |
    'y';

ControllerScalarPropertyMember returns string:
    'speed' |
    'volume';

ControllerScalarCallMember returns string:
    'duration' |
    'time';

ControllerBooleanPropertyAccessSegment returns PropertyAccess:
    '.' member=ControllerBooleanPropertyMember;

ControllerBooleanPropertyMember returns string:
    'paused';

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
    scalar=ScalarExpr text=StringExpr truthy=BooleanExpr key=InputKey?;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
