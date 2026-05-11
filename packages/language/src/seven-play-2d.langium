grammar SevenPlay2D

import 'seven-play-core';

interface Program2D extends Program {}

interface Entity2D extends Entity {}

interface SoundOption {}

interface SoundControllerSystem extends System, ControllerTarget {
    name: string
    sound: @Sound
    options: SoundOption[]
}

entry Program2D returns Program2D:
    Program2DRootFirst | Program2DConfigFirst | Program2DSpritesFirst;

Program2DRootFirst returns Program2D:
    root=RootEntity2D (config=Config sprites=Sprites | sprites=Sprites config=Config | config=Config | sprites=Sprites)? sounds=Sounds?;

Program2DConfigFirst returns Program2D:
    config=Config (sprites=Sprites root=RootEntity2D | root=RootEntity2D sprites=Sprites | root=RootEntity2D) sounds=Sounds?;

Program2DSpritesFirst returns Program2D:
    sprites=Sprites (config=Config root=RootEntity2D | root=RootEntity2D config=Config | root=RootEntity2D) sounds=Sounds?;

Config returns Config:
    'config' '{'
        ConfigSections
    '}' ';';

fragment ConfigSections:
    ('background' background=STRING';')?;

Sprite returns Sprite: name=ID src=STRING;
Sprites returns Sprites: 'sprites' '[' (items+=Sprite (',' items+=Sprite)*)? ']' ';';
Sound returns Sound: name=ID src=STRING;
Sounds returns Sounds: 'sounds' '[' (items+=Sound (',' items+=Sound)*)? ']' ';';

RootEntity2D returns Entity2D:
    'entity' RootEntity2DBody;

ChildEntity2D returns Entity2D:
    ChildEntity2DBody;

fragment RootEntity2DBody:
    '{'
        Entity2DSectionList
    '}' ';';

fragment ChildEntity2DBody:
    '{'
        Entity2DSectionList
        'name' name=ID';'
        Entity2DSectionList
    '}' ';';

fragment Entity2DSectionList:
    (Entity2DChildrenSection | Entity2DComponentsSection | Entity2DSystemsSection | Entity2DEventsSection)*;

fragment Entity2DChildrenSection:
    'children' '[' (children+=ChildEntity2D)* ']' ';';

fragment Entity2DComponentsSection:
    'components' '[' (components+=Component';')* ']' ';';

fragment Entity2DSystemsSection:
    'systems' '[' (systems+=System';')* ']' ';';

fragment Entity2DEventsSection:
    'events' '[' (events+=Event)* ']' ';';

Component returns Component:
    AnchorComponent |
    CircleComponent |
    DirComponent |
    HexColorComponent |
    OpacityComponent |
    OutlineComponent |
    PolygonComponent |
    PosComponent |
    RectComponent |
    RgbColorComponent |
    RotateComponent |
    ScaleVec2Component |
    ScaleScalarComponent |
    SpeedComponent |
    SpriteComponent |
    TextComponent |
    VelocityComponent;

AnchorValue returns string:
    'center' |
    'topleft' |
    'topright' |
    'bottomleft' |
    'bottomright';

AnchorComponent: 'anchor' anchor=AnchorValue;
CircleComponent: 'circle' radius=ScalarExpr;
HexColorComponent: 'hexColor' hex=STRING;
OpacityComponent: 'opacity' opacity=ScalarExpr;
OutlineComponent: 'outline' width=ScalarExpr (options+=OutlineOption)*;
PolygonComponent: 'polygon' '[' (vertices+=Vec2LiteralExpr (',' vertices+=Vec2LiteralExpr)*)? ']' ';';
PosComponent: 'pos' pos=Vec2Expr;
RectComponent: 'rect' width=ScalarExpr height=ScalarExpr;
RgbColorComponent: 'rgbColor' r=ScalarExpr g=ScalarExpr b=ScalarExpr;
RotateComponent: 'rotate' angle=ScalarExpr;
ScaleScalarComponent: 'scale' scale=ScalarExpr;
ScaleVec2Component: 'scale' scale=Vec2Expr;
SpeedComponent: 'speed' speed=ScalarExpr;
SpriteComponent: 'sprite' spriteRef=[Sprite:ID];
TextComponent: 'text' content=StringExpr;
DirComponent: 'dir' dir=Vec2Expr;
VelocityComponent: 'velocity' velocity=Vec2Expr;

OutlineOption:
    OutlineColorOption |
    OutlineOpacityOption;

OutlineColorOption: 'color' color=STRING;
OutlineOpacityOption: 'opacity' opacity=ScalarExpr;

Vec2Expr returns Vec2Expr:
    EntityVec2AccessExpr | Vec2LiteralExpr;

Vec2LiteralExpr: x=ScalarExpr y=ScalarExpr;

StringExpr returns StringExpr:
    ConditionalStringExpr | ConcatStringExpr | FixedStringExpr | StringLiteralExpr;

StringLiteralExpr: value=STRING;
ConcatStringExpr: 'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';
FixedStringExpr: 'fixed' '(' value=ScalarExpr ')' digits=NUMBER;
ConditionalStringExpr: 'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;

ScalarExpr returns ScalarExpr:
    ScalarAddExpr;

ScalarAddExpr returns ScalarExpr:
    ScalarMulExpr
    ({infer AddScalarExpr.left=current} '+' right=ScalarMulExpr
    | {infer SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

ScalarMulExpr returns ScalarExpr:
    ScalarPrimaryExpr
    ({infer MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr
    | {infer DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr)*;

ScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    ControllerAccessExpr |
    BuiltinScalarRefExpr |
    EntityScalarAccessExpr |
    LocalScalarRefExpr |
    '(' ScalarExpr ')';

NumberLiteralExpr: {infer NumberLiteralExpr} value=NUMBER;
BuiltinScalarRefExpr:
    builtin=[BuiltinScalar:BuiltinScalarName];

BuiltinScalarName returns string:
    'dt' |
    'width' |
    'height';

EntityScalarAccessExpr returns EntityAccessExpr:
    entity=[Entity:ID] access+=EntityScalarPropertyAccessSegment |
    entity=[Entity:ID] access+=EntityVec2PropertyAccessSegment access+=EntityVectorAxisAccessSegment;

EntityVec2AccessExpr returns EntityAccessExpr:
    entity=[Entity:ID] access+=EntityVec2PropertyAccessSegment;

LocalScalarRefExpr: 'local' local=ID;

ControllerAccessExpr returns ControllerAccessExpr:
    'controller' controller=[SoundControllerSystem:ID] access+=ControllerAccessSegment;

ControllerAccessSegment returns Access:
    ControllerPropertyAccessSegment |
    ControllerCallAccessSegment;

ControllerPropertyAccessSegment returns PropertyAccess:
    '.' member=ControllerPropertyMember;

ControllerCallAccessSegment returns CallAccess:
    '.' member=ControllerCallMember '(' ')';

ControllerPropertyMember returns string:
    'paused' |
    'speed' |
    'volume';

ControllerCallMember returns string:
    'duration' |
    'time';

EntityScalarPropertyAccessSegment returns PropertyAccess:
    '.' member=EntityScalarPropertyMember;

EntityVec2PropertyAccessSegment returns PropertyAccess:
    '.' member=EntityVec2PropertyMember;

EntityVectorAxisAccessSegment returns PropertyAccess:
    '.' member=EntityVectorAxisMember;

EntityScalarPropertyMember returns string:
    'angle' |
    'height' |
    'opacity' |
    'radius' |
    'speed' |
    'width';

EntityVec2PropertyMember returns string:
    'dir' |
    'pos' |
    'velocity';

EntityVectorAxisMember returns string:
    'x' |
    'y';

Event returns Event:
    KeyPressEvent | KeyDownEvent | KeyPressRepeatEvent | TouchStartEvent | DrawEvent | UpdateEvent;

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

KeyPressEvent: name=ID 'keyPress' key=InputKey EventCallbacks;
KeyDownEvent: name=ID 'keyDown' key=InputKey EventCallbacks;
KeyPressRepeatEvent: name=ID 'keyPressRepeat' key=InputKey EventCallbacks;
TouchStartEvent: name=ID 'touchStart' EventCallbacks;
DrawEvent: name=ID 'draw' EventCallbacks;
UpdateEvent: name=ID 'update' EventCallbacks;

fragment EventCallbacks:
    '{' (callbacks+=System';')* '}' ';';

BooleanExpr returns BooleanExpr:
    BooleanOrExpr;

BooleanOrExpr returns BooleanExpr:
    BooleanAndExpr ({infer OrBooleanExpr.left=current} '||' right=BooleanAndExpr)*;

BooleanAndExpr returns BooleanExpr:
    BooleanUnaryExpr ({infer AndBooleanExpr.left=current} '&&' right=BooleanUnaryExpr)*;

BooleanUnaryExpr returns BooleanExpr:
    {infer NotBooleanExpr} '!' value=BooleanUnaryExpr |
    BooleanPrimaryExpr;

BooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    ControllerAccessExpr |
    ScalarComparisonExpr |
    '(' BooleanExpr ')';

BooleanLiteralExpr: {infer BooleanLiteralExpr} value=('true' | 'false');
ScalarComparisonExpr returns BooleanExpr:
    ScalarExpr (
        {infer EqScalarExpr.left=current} '==' right=ScalarExpr |
        {infer NeScalarExpr.left=current} '!=' right=ScalarExpr |
        {infer GteScalarExpr.left=current} '>=' right=ScalarExpr |
        {infer LteScalarExpr.left=current} '<=' right=ScalarExpr |
        {infer GtScalarExpr.left=current} '>' right=ScalarExpr |
        {infer LtScalarExpr.left=current} '<' right=ScalarExpr
    );

System returns System:
    ArrowKeysMovementSystem |
    ConstantVelocitySystem |
    CallSystem |
    DebugLogSystem |
    DrawRectSystem |
    DrawTextSystem |
    IfSystem |
    KaboomSystem |
    LetSystem |
    MoveBySystem |
    MoveToSystem |
    PauseSoundSystem |
    PlaySoundOnceSystem |
    SoundControllerSystem |
    RotateSystem |
    SetSystem |
    SetVolumeSystem |
    ResumeSoundSystem |
    SpinSystem |
    ToggleSoundSystem;

DebugLogSystem: 'log' (args+=(STRING)*)?;
KaboomSystem: 'kaboom' position=Vec2Expr;
MoveBySystem: 'moveBy' by=Vec2Expr;
MoveToSystem: 'moveTo' position=Vec2Expr;
RotateSystem: 'rotateBy' by=ScalarExpr;
SetVolumeSystem: 'setVolume' value=ScalarExpr;
DrawRectSystem:
    'drawRect'
    pos=Vec2Expr
    width=ScalarExpr
    height=ScalarExpr
    ('color' color=STRING)?;
DrawTextSystem:
    'drawText'
    content=StringExpr
    pos=Vec2Expr
    ('size' size=ScalarExpr)?;

SoundOption returns SoundOption:
    LoopSoundOption |
    DetuneSoundOption |
    PausedSoundOption |
    VolumeSoundOption |
    SpeedSoundOption;

LoopSoundOption: {infer LoopSoundOption} 'loop';
DetuneSoundOption: 'detune' detune=ScalarExpr;
PausedSoundOption: {infer PausedSoundOption} 'paused';
VolumeSoundOption: 'volume' volume=ScalarExpr;
SpeedSoundOption: 'speed' speed=ScalarExpr;

SoundControllerSystem returns SoundControllerSystem:
    name=ID 'soundController' sound=[Sound:ID] (options+=SoundOption)*;

PauseSoundSystem: 'pauseSound' controller=[SoundControllerSystem:ID];
ResumeSoundSystem: 'resumeSound' controller=[SoundControllerSystem:ID];
ToggleSoundSystem: 'toggleSound' controller=[SoundControllerSystem:ID];
PlaySoundOnceSystem: 'playSoundOnce' sound=[Sound:ID] (options+=SoundOption)*;

IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System';')* '}' ('else' '{' (elseBranch+=System';')* '}')?;

LetSystem:
    'let' name=ID value=ScalarExpr;

SetSystem:
    'set' target=AssignmentTarget value=AssignmentValue;

AssignmentTarget:
    LocalAssignmentTarget |
    ControllerAssignmentTarget;

LocalAssignmentTarget:
    local=LocalScalarRefExpr;

ControllerAssignmentTarget:
    'controller' controller=[SoundControllerSystem:ID] access=ControllerPropertyAccessSegment;

AssignmentValue:
    ScalarExpr |
    BooleanExpr;

CallSystem:
    target=CallTarget '(' (args+=CallArg (',' args+=CallArg)*)? ')';

CallTarget:
    EntityCallTarget |
    EventCallTarget |
    SoundControllerCallTarget;

EntityCallTarget:
    'entity' entity=[Entity:ID] '.' method=EntityCallMethod;

EventCallTarget:
    'event' event=[Event:ID] '.' method=EventCallMethod;

SoundControllerCallTarget:
    'controller' controller=[SoundControllerSystem:ID] '.' method=SoundControllerCallMethod;

EntityCallMethod returns string:
    'destroy' |
    'nudge';

EventCallMethod returns string:
    'cancel';

SoundControllerCallMethod returns string:
    'seek' |
    'setLabel';

CallArg:
    BooleanExpr |
    ScalarExpr |
    StringExpr |
    Vec2CallArg;

Vec2CallArg: 'vec2' value=Vec2Expr;

SpinSystem:
    'spin' speed=ScalarExpr;

ConstantVelocitySystem:
    'constantVelocity' velocity=Vec2Expr;

ArrowKeysMovementSystem:
    'arrowKeysMovement' speed=ScalarExpr;
