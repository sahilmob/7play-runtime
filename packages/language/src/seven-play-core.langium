grammar SevenPlayCore

interface Program {
    config?: Config
    root: Entity
    sprites?: Sprites
    sounds?: Sounds
}

interface Expression {}

interface Statement {}

interface StateValue extends Expression {}

interface ReferenceTarget {}

interface StateTarget extends ReferenceTarget {}

interface ScalarTarget extends ReferenceTarget {}

interface LocalBindingTarget extends ReferenceTarget {
    name: string
}

interface Entity extends ScalarTarget {
    children: Entity[]
    components: Component[]
    events: Event[]
    name?: string
    states: StateBinding[]
    systems: Statement[]
}

interface StateBinding extends AccessTarget {}

interface ScalarStateBinding extends StateBinding, ScalarTarget {
    value: ScalarExpr
}

interface BooleanStateBinding extends StateBinding {
    value: BooleanExpr
}

interface StringStateBinding extends StateBinding {
    value: StringExpr
}

interface Component {}

interface VisibleComponent extends Component {
    visible: BooleanExpr
}

interface System extends Statement {}

interface LetSystem extends System {
    name: string
    value: ScalarExpr
}

interface LocalAssignmentTarget {
    local: @LocalBindingTarget
}

interface SetSystem extends System {
    target: LocalAssignmentTarget | SettableRefExpr
    value: AssignmentValue
}

interface SettableRefExpr extends GenericRefExpr {}

// Shared call contract. Family grammars provide the concrete target syntax and arg unions.
interface CallArg extends Expression {}

interface CallMethodTarget {
    name: string
}

interface CallTarget {}

interface CallSystem extends System {
    args: CallArg[]
    target: CallTarget
}

interface EntityCallTarget extends CallTarget {
    entity: @Entity
    method: @CallMethodTarget
}

interface EventCallTarget extends CallTarget {
    event: @Event
    method: @CallMethodTarget
}

interface SoundControllerCallTarget extends CallTarget {
    controller: @ControllerTarget
    method: @CallMethodTarget
}

// Shared control-flow contract. Family grammars provide the concrete recursive statement surface.
interface IfSystem extends System {
    condition: BooleanExpr
    elseBranch: Statement[]
    thenBranch: Statement[]
}

interface RepeatSystem extends System {
    body: Statement[]
    count: ScalarExpr
    local?: string
}

interface Event {
    callbacks: Statement[]
    name: string
}

interface CameraFollowConfig {
    target: @Entity
    minX?: number
    maxX?: number
    minZ?: number
    maxZ?: number
}

interface Config {
    background?: string
    view?: string
    camera?: CameraFollowConfig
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

interface SoundOption {}

interface LoopSoundOption extends SoundOption {}

interface DetuneSoundOption extends SoundOption {
    detune: ScalarExpr
}

interface PausedSoundOption extends SoundOption {}

interface VolumeSoundOption extends SoundOption {
    volume: ScalarExpr
}

interface SpeedSoundOption extends SoundOption {
    speed: ScalarExpr
}

interface SoundControllerSystem extends System, ControllerTarget {
    name: string
    sound: @Sound
    options: SoundOption[]
}

interface PauseSoundSystem extends System {
    controller: @SoundControllerSystem
}

interface ResumeSoundSystem extends System {
    controller: @SoundControllerSystem
}

interface ToggleSoundSystem extends System {
    controller: @SoundControllerSystem
}

interface PlaySoundOnceSystem extends System {
    sound: @Sound
    options: SoundOption[]
}

interface SetVolumeSystem extends System {
    value: ScalarExpr
}

interface Vec2Expr extends Expression, CallArg {}

interface StringExpr extends Expression, CallArg {}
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

interface ScalarExpr extends Expression, CallArg {}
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
interface GenericRefExpr extends ScalarExpr, BooleanExpr, StringExpr, Vec2Expr, AccessExpr {
    target: @ReferenceTarget
}
interface LocalScalarRefExpr extends ScalarExpr {
    local: string
}

interface BooleanExpr extends Expression, CallArg {}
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
interface OverlapExpr extends BooleanExpr {
    left: @Entity
    right: @Entity
}
interface BuiltinScalar extends ScalarTarget {
    name: string
}
interface PointerTarget extends ReferenceTarget {}

interface ControllerTarget extends ReferenceTarget {}

interface AccessExpr {
    access: Access[]
}

interface AccessTarget {
    name: string
}

interface Access {
    member: @AccessTarget
}

interface PropertyAccess extends Access {}

interface CallAccess extends Access {}

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

StringLiteralExpr returns StringLiteralExpr:
    value=STRING;

StringExpr returns StringExpr:
    ConditionalStringExpr | ConcatStringExpr | FixedStringExpr | StringLiteralExpr | GenericRefExpr;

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
    GenericRefExpr |
    OverlapExpr |
    ScalarComparisonExpr |
    '(' BooleanExpr ')';

OverlapExpr returns OverlapExpr:
    'overlaps' '(' left=[Entity:Identifier] ',' right=[Entity:Identifier] ')';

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
    GenericRefExpr |
    '(' ScalarExpr ')';

GenericRefExpr returns GenericRefExpr:
    target=[ReferenceTarget:ReferenceTargetName]
    (
        access+=PropertyAccessSegment (access+=PropertyAccessSegment)? |
        access+=CallAccessSegment
    )?;

SystemCore returns System:
    LetSystem |
    SetSystem;

CoreStateBinding returns StateBinding:
    ScalarStateBinding |
    BooleanStateBinding |
    StringStateBinding;

Identifier returns string:
    ID |
    'carried' |
    'capacity' |
    'complete' |
    'count' |
    'dragging' |
    'follow' |
    'goal' |
    'hovered' |
    'progress' |
    'speed' |
    'stock' |
    'unlocked';

ScalarStateBinding returns ScalarStateBinding:
    'scalar' name=Identifier value=ScalarExpr;

BooleanStateBinding returns BooleanStateBinding:
    'boolean' name=Identifier value=BooleanExpr;

StringStateBinding returns StringStateBinding:
    'string' name=Identifier value=StringExpr;

LetSystem returns LetSystem:
    'let' name=Identifier value=ScalarExpr;

SetSystem returns SetSystem:
    'set' (
        target=LocalAssignmentTarget value=ScalarExpr |
        target=SettableRefExpr value=AssignmentValue
    );

SettableRefExpr returns SettableRefExpr:
    target=[ReferenceTarget:ReferenceTargetName]
    (
        access+=PropertyAccessSegment (access+=PropertyAccessSegment)? |
        access+=CallAccessSegment
    );

LocalAssignmentTarget returns LocalAssignmentTarget:
    local=[LocalBindingTarget:Identifier];

AssignmentValue:
    ScalarExpr |
    BooleanExpr |
    StringExpr;

ReferenceTargetName returns string:
    Identifier |
    'state' |
    'dt' |
    'time' |
    'height' |
    'width' |
    'unlocked';

PropertyAccessSegment returns PropertyAccess:
    '.' member=[AccessTarget:AccessName];

CallAccessSegment returns CallAccess:
    '.' member=[AccessTarget:AccessName] '(' ')';

// Technical parser hook for keyword-like member names after '.'.
// Semantic ownership of valid members remains in the family language layer.
AccessName returns string:
    ID |
    'angle' |
    'capacity' |
    'carried' |
    'complete' |
    'dir' |
    'dragging' |
    'duration' |
    'goal' |
    'height' |
    'hovered' |
    'opacity' |
    'paused' |
    'pos' |
    'progress' |
    'radius' |
    'rotate' |
    'scale' |
    'speed' |
    'stock' |
    'state' |
    'time' |
    'unlocked' |
    'velocity' |
    'volume' |
    'width' |
    'x' |
    'y' |
    'z';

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
    scalar=ScalarExpr
    text=StringExpr
    truthy=BooleanExpr
    key=InputKey?
    (states+=CoreStateBinding ';')*
    (systems+=SystemCore ';')*;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
