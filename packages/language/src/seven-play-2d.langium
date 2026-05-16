grammar SevenPlay2D

import 'seven-play-core';

interface Program2D extends Program {}

interface Entity2D extends Entity {}
interface AreaComponent extends Component {}
interface DraggableComponent extends Component {}
interface DroppableComponent extends Component {}
interface GoalZoneComponent extends Component {}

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

Sprite returns Sprite: name=Identifier src=STRING;
Sprites returns Sprites: 'sprites' '[' (items+=Sprite (',' items+=Sprite)*)? ']' ';';
Sound returns Sound: name=Identifier src=STRING;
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
        'name' name=Identifier';'
        Entity2DSectionList
    '}' ';';

fragment Entity2DSectionList:
    (Entity2DChildrenSection | Entity2DComponentsSection | Entity2DStateSection | Entity2DSystemsSection | Entity2DEventsSection)*;

fragment Entity2DChildrenSection:
    'children' '[' (children+=ChildEntity2D)* ']' ';';

fragment Entity2DComponentsSection:
    'components' '[' (components+=Component';')* ']' ';';

fragment Entity2DStateSection:
    'state' '[' (states+=StateBinding';')* ']' ';';

fragment Entity2DSystemsSection:
    'systems' '[' (systems+=System';')* ']' ';';

fragment Entity2DEventsSection:
    'events' '[' (events+=Event)* ']' ';';

StateBinding returns StateBinding:
    CoreStateBinding;

Component returns Component:
    AreaComponent |
    DraggableComponent |
    DroppableComponent |
    GoalZoneComponent |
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
    ScaleComponent |
    SpeedComponent |
    SpriteComponent |
    TextComponent |
    VisibleComponent |
    VelocityComponent;

AreaComponent returns AreaComponent: {AreaComponent} 'area';
DraggableComponent returns DraggableComponent: {DraggableComponent} 'draggable';
DroppableComponent returns DroppableComponent: {DroppableComponent} 'droppable';
GoalZoneComponent returns GoalZoneComponent: {GoalZoneComponent} 'goalZone';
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
ScaleComponent:
    'scale' (scalar=ScalarExpr | vec2=Vec2LiteralExpr);
SpeedComponent: 'speed' speed=ScalarExpr;
SpriteComponent: 'sprite' spriteRef=[Sprite:ID];
TextComponent: 'text' content=StringExpr;
VisibleComponent returns VisibleComponent: 'visible' visible=BooleanExpr;
DirComponent: 'dir' dir=Vec2Expr;
VelocityComponent: 'velocity' velocity=Vec2Expr;

OutlineOption:
    OutlineColorOption |
    OutlineOpacityOption;

OutlineColorOption: 'color' color=STRING;
OutlineOpacityOption: 'opacity' opacity=ScalarExpr;

Vec2Expr returns Vec2Expr:
    GenericRefExpr | Vec2LiteralExpr;

Vec2LiteralExpr:
    'vec2' '(' x=ScalarExpr ',' y=ScalarExpr ')';

Event returns Event:
    KeyPressEvent | KeyDownEvent | KeyPressRepeatEvent | TouchStartEvent | DragStartEvent | DragMoveEvent | DragEndEvent | EnterEvent | ExitEvent | DrawEvent | UpdateEvent;

KeyPressEvent: name=Identifier 'keyPress' key=InputKey EventCallbacks;
KeyDownEvent: name=Identifier 'keyDown' key=InputKey EventCallbacks;
KeyPressRepeatEvent: name=Identifier 'keyPressRepeat' key=InputKey EventCallbacks;
TouchStartEvent: name=Identifier 'touchStart' EventCallbacks;
DragStartEvent: name=Identifier 'dragStart' EventCallbacks;
DragMoveEvent: name=Identifier 'dragMove' EventCallbacks;
DragEndEvent: name=Identifier 'dragEnd' EventCallbacks;
EnterEvent: name=Identifier 'enter' target=[Entity:Identifier] EventCallbacks;
ExitEvent: name=Identifier 'exit' target=[Entity:Identifier] EventCallbacks;
DrawEvent: name=Identifier 'draw' EventCallbacks;
UpdateEvent: name=Identifier 'update' EventCallbacks;

fragment EventCallbacks:
    '{' (callbacks+=System';')* '}' ';';

System returns System:
    SystemCore |
    ArrowKeysMovementSystem |
    ConstantVelocitySystem |
    CallSystem |
    DebugLogSystem |
    DrawRectSystem |
    DrawTextSystem |
    IfSystem |
    KaboomSystem |
    MoveBySystem |
    MoveToSystem |
    PauseSoundSystem |
    PlaySoundOnceSystem |
    SoundControllerSystem |
    RotateSystem |
    SetVolumeSystem |
    ResumeSoundSystem |
    SpinSystem |
    ToggleSoundSystem;

DebugLogSystem: 'log' (args+=StringExpr)*;
KaboomSystem: 'kaboom' position=Vec2Expr;
MoveBySystem: 'moveBy' by=Vec2Expr;
MoveToSystem: 'moveTo' position=Vec2Expr;
RotateSystem: 'rotateBy' by=ScalarExpr;
SetVolumeSystem returns SetVolumeSystem: 'setVolume' value=ScalarExpr;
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

LoopSoundOption returns LoopSoundOption: {LoopSoundOption} 'loop';
DetuneSoundOption returns DetuneSoundOption: 'detune' detune=ScalarExpr;
PausedSoundOption returns PausedSoundOption: {PausedSoundOption} 'paused';
VolumeSoundOption returns VolumeSoundOption: 'volume' volume=ScalarExpr;
SpeedSoundOption returns SpeedSoundOption: 'speed' speed=ScalarExpr;

SoundControllerSystem returns SoundControllerSystem:
    name=Identifier 'soundController' sound=[Sound:ID] (options+=SoundOption)*;

PauseSoundSystem returns PauseSoundSystem: 'pauseSound' controller=[SoundControllerSystem:ID];
ResumeSoundSystem returns ResumeSoundSystem: 'resumeSound' controller=[SoundControllerSystem:ID];
ToggleSoundSystem returns ToggleSoundSystem: 'toggleSound' controller=[SoundControllerSystem:ID];
PlaySoundOnceSystem returns PlaySoundOnceSystem:
    'playSoundOnce' sound=[Sound:ID] (options+=SoundOption)*;

// Concrete recursive parser rule stays in 2D, but returns the shared core IfSystem type.
IfSystem returns IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System';')* '}' ('else' '{' (elseBranch+=System';')* '}')?;

// Concrete target syntax and arg union stay in 2D, but return shared core call types.
CallSystem returns CallSystem:
    target=CallTarget '(' (args+=CallArg (',' args+=CallArg)*)? ')';

CallTarget returns CallTarget:
    EntityCallTarget |
    EventCallTarget |
    SoundControllerCallTarget;

EntityCallTarget returns EntityCallTarget:
    'entity' entity=[Entity:Identifier] '.' method=[CallMethodTarget:CallMethodName];

EventCallTarget returns EventCallTarget:
    'event' event=[Event:ID] '.' method=[CallMethodTarget:CallMethodName];

SoundControllerCallTarget returns SoundControllerCallTarget:
    'controller' controller=[SoundControllerSystem:ID] '.' method=[CallMethodTarget:CallMethodName];

CallMethodName returns string:
    ID |
    'destroy' |
    'nudge' |
    'cancel' |
    'seek' |
    'setLabel';

CallArg returns CallArg:
    BooleanExpr |
    ScalarExpr |
    StringExpr |
    Vec2Expr;

SpinSystem:
    'spin' speed=ScalarExpr;

ConstantVelocitySystem:
    'constantVelocity' velocity=Vec2Expr;

ArrowKeysMovementSystem:
    'arrowKeysMovement' speed=ScalarExpr;
